"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { MESSAGE_ACCES_ADMIN, sessionAdmin, type EtatFormulaire } from "@/lib/autorisation";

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
  if (!(await sessionAdmin())) return { erreur: MESSAGE_ACCES_ADMIN };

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

  const existant = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existant) return { erreur: "Ce courriel est déjà utilisé par un autre compte." };

  const passwordHash = await bcrypt.hash(motDePasse, 12);

  try {
    await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: "MEMBRE",
        membre: {
          create: { prenom, nom, categorie },
        },
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { erreur: "Ce courriel est déjà utilisé par un autre compte." };
    }
    console.error("Création de membre impossible :", error);
    return { erreur: "Une erreur est survenue lors de la création du membre." };
  }

  revalidatePath("/membres/administration");
  revalidatePath("/membres/annuaire");
  return { succes: `Le membre ${prenom} ${nom} a été créé.` };
}

const changerStatutSchema = z.object({
  membreId: z.string().min(1).max(64),
  statut: z.enum(["ACTIF", "INACTIF"]),
});

// Utilisée via `.bind(null, membreId, statut)` avec useActionState (fonctionne aussi sans JavaScript).
export async function changerStatutMembreAction(
  membreId: string,
  statut: "ACTIF" | "INACTIF",
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _etat?: EtatFormulaire,
): Promise<EtatFormulaire> {
  const session = await sessionAdmin();
  if (!session) return { erreur: MESSAGE_ACCES_ADMIN };

  const resultat = changerStatutSchema.safeParse({ membreId, statut });
  if (!resultat.success) return { erreur: "Requête invalide." };

  const membre = await prisma.membre.findUnique({
    where: { id: resultat.data.membreId },
    select: { userId: true },
  });
  if (!membre) return { erreur: "Membre introuvable." };

  // Un administrateur ne peut pas se désactiver lui-même (il se bloquerait dehors).
  if (resultat.data.statut === "INACTIF" && membre.userId === session.user.id) {
    return { erreur: "Vous ne pouvez pas désactiver votre propre compte." };
  }

  await prisma.membre.update({ where: { id: resultat.data.membreId }, data: { statut: resultat.data.statut } });
  revalidatePath("/membres/administration");
  revalidatePath("/membres/annuaire");
  return undefined;
}
