"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { lireAdresse, validerAdresse } from "@/lib/adresse";
import { prisma } from "@/lib/prisma";
import { MESSAGE_ACCES_REFUSE, sessionAvec, type EtatFormulaire } from "@/lib/autorisation";
import { estDernierAdministrateurActif, MESSAGE_COMPTE_EQUIPE, MESSAGE_DERNIER_ADMIN, peutGererCompte } from "@/lib/garde-fous";
import { journaliser } from "@/lib/journal";
import { notifierStatutModifie } from "@/lib/notifications";

const creerMembreSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Le courriel est requis.")
    .max(254, "Courriel trop long.")
    .pipe(z.email("Courriel invalide.")),
  prenom: z.string().trim().min(1, "Le prénom est requis.").max(100, "Prénom trop long (100 caractères max)."),
  nom: z.string().trim().min(1, "Le nom est requis.").max(100, "Nom trop long (100 caractères max)."),
  categorie: z.enum(["FONDATEUR", "ACTIF"], "Catégorie invalide."),
  // bcrypt ne prend en compte que les 72 premiers octets.
  motDePasse: z
    .string()
    .min(8, "Le mot de passe temporaire doit contenir au moins 8 caractères.")
    .max(72, "Le mot de passe temporaire doit contenir au plus 72 caractères."),
});

export async function creerMembreAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await sessionAvec("membres.modifier");
  if (!session) return { erreur: MESSAGE_ACCES_REFUSE };

  const resultat = creerMembreSchema.safeParse({
    email: formData.get("email") ?? "",
    prenom: formData.get("prenom") ?? "",
    nom: formData.get("nom") ?? "",
    categorie: formData.get("categorie") ?? "ACTIF",
    motDePasse: formData.get("motDePasse") ?? "",
  });
  if (!resultat.success) {
    return { erreur: resultat.error.issues[0]?.message ?? "Champs invalides." };
  }

  const { email, prenom, nom, categorie, motDePasse } = resultat.data;

  const adresseValidee = validerAdresse(lireAdresse(formData), { ignorerSansAdresse: true });
  if (!adresseValidee.ok) return { erreur: adresseValidee.erreur };

  const existant = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existant) return { erreur: "Ce courriel est déjà utilisé par un autre compte." };

  const passwordHash = await bcrypt.hash(motDePasse, 12);

  let membreId: string;
  try {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: "MEMBRE",
        doitChangerMotDePasse: true,
        membre: {
          create: { prenom, nom, categorie, ...adresseValidee.adresse },
        },
      },
      select: { membre: { select: { id: true } } },
    });
    membreId = user.membre!.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { erreur: "Ce courriel est déjà utilisé par un autre compte." };
    }
    console.error("Création de membre impossible :", error);
    return { erreur: "Une erreur est survenue lors de la création du membre." };
  }

  await journaliser(session, "membre.cree", { type: "membre", id: membreId, libelle: `${prenom} ${nom}` }, { courriel: email });
  revalidatePath("/membres/administration");
  revalidatePath("/membres/annuaire");
  return { succes: `Le membre ${prenom} ${nom} a été créé.` };
}

const changerStatutSchema = z.object({
  membreId: z.string().min(1).max(64),
  statut: z.enum(["ACTIF", "SUSPENDU", "INACTIF"]),
});

export async function changerStatutMembreAction(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const session = await sessionAvec("membres.modifier");
  if (!session) return { erreur: MESSAGE_ACCES_REFUSE };

  const resultat = changerStatutSchema.safeParse({
    membreId: formData.get("membreId"),
    statut: formData.get("statut"),
  });
  if (!resultat.success) return { erreur: "Requête invalide." };

  const membre = await prisma.membre.findUnique({
    where: { id: resultat.data.membreId },
    select: { userId: true, prenom: true, nom: true, statut: true, user: { select: { role: true, email: true } } },
  });
  if (!membre) return { erreur: "Membre introuvable." };
  if (!peutGererCompte(session, membre.user.role)) return { erreur: MESSAGE_COMPTE_EQUIPE };

  if (resultat.data.statut !== "ACTIF") {
    // Un utilisateur ne peut pas se désactiver lui-même (il se bloquerait dehors).
    if (membre.userId === session.user.id) return { erreur: "Vous ne pouvez pas désactiver votre propre compte." };
    if (await estDernierAdministrateurActif(membre.userId)) return { erreur: MESSAGE_DERNIER_ADMIN };
  }

  await prisma.membre.update({ where: { id: resultat.data.membreId }, data: { statut: resultat.data.statut } });
  await journaliser(
    session,
    "membre.statut",
    { type: "membre", id: resultat.data.membreId, libelle: `${membre.prenom} ${membre.nom}` },
    { avant: membre.statut, apres: resultat.data.statut },
  );
  if (resultat.data.statut !== membre.statut) notifierStatutModifie(membre.user.email, membre.prenom, resultat.data.statut);
  revalidatePath("/membres/administration");
  revalidatePath("/membres/annuaire");
  return undefined;
}
