"use server";

// Modification et suppression d'un membre.
// (Les actions de création/désactivation rapide restent dans ../actions.ts.)

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { lireAdresse, validerAdresse } from "@/lib/adresse";
import { exigerPermission } from "@/lib/autorisation";
import type { EtatFormulaire } from "@/lib/contenu";
import { estDernierAdministrateurActif, MESSAGE_COMPTE_EQUIPE, MESSAGE_DERNIER_ADMIN, peutGererCompte } from "@/lib/garde-fous";
import { journaliser } from "@/lib/journal";
import { aPermission, ROLES } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { notifierCourrielModifie, notifierRoleModifie, notifierStatutModifie } from "@/lib/notifications";

const schemaId = z.string().trim().min(1).max(50);

const schemaMembre = z.object({
  prenom: z.string().trim().min(1, "Le prénom est requis.").max(100, "Prénom trop long."),
  nom: z.string().trim().min(1, "Le nom est requis.").max(100, "Nom trop long."),
  email: z.string().trim().toLowerCase().max(254, "Courriel trop long.").pipe(z.email("Courriel invalide.")),
  telephone: z
    .string()
    .trim()
    .max(30, "Numéro de téléphone trop long.")
    .refine((v) => v === "" || /^[0-9+().\s-]{7,30}$/.test(v), "Numéro de téléphone invalide."),
  categorie: z.enum(["FONDATEUR", "ACTIF"], { error: "Catégorie invalide." }),
  statut: z.enum(["ACTIF", "SUSPENDU", "INACTIF"], { error: "Statut invalide." }),
  organisation: z.string().trim().max(150, "Organisation trop longue."),
  // Absent du formulaire pour qui ne peut pas attribuer les rôles : le rôle actuel est alors conservé.
  role: z.enum(ROLES, { error: "Rôle invalide." }).optional(),
});

function revaliderMembres(id?: string) {
  revalidatePath("/membres/administration");
  revalidatePath("/membres/administration/cotisations");
  revalidatePath("/membres/administration/apercu");
  revalidatePath("/membres/annuaire");
  revalidatePath("/conseil");
  if (id) revalidatePath(`/membres/administration/membres/${id}`);
}

export async function modifierMembreAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("membres.modifier");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Membre introuvable." };
  const resultat = schemaMembre.safeParse({
    prenom: formData.get("prenom") ?? "",
    nom: formData.get("nom") ?? "",
    email: formData.get("email") ?? "",
    telephone: formData.get("telephone") ?? "",
    categorie: formData.get("categorie"),
    statut: formData.get("statut"),
    role: formData.get("role") ?? undefined,
    organisation: formData.get("organisation") ?? "",
  });
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const d = resultat.data;

  const membre = await prisma.membre.findUnique({ where: { id: id.data }, include: { user: { select: { id: true, role: true, email: true } } } });
  if (!membre) return { erreur: "Membre introuvable." };
  if (!peutGererCompte(session, membre.user.role)) return { erreur: MESSAGE_COMPTE_EQUIPE };

  const adresseValidee = validerAdresse(lireAdresse(formData), { paysActuel: membre.pays });
  if (!adresseValidee.ok) return { erreur: adresseValidee.erreur };
  const adresse = adresseValidee.adresse;

  const peutChangerRole = aPermission(session.user.role, "membres.roles");
  const nouveauRole = peutChangerRole && d.role ? d.role : membre.user.role;

  const estSoiMeme = membre.userId === session.user.id;
  if (estSoiMeme && nouveauRole !== membre.user.role) return { erreur: "Vous ne pouvez pas modifier votre propre rôle." };
  if (estSoiMeme && d.statut !== "ACTIF") return { erreur: "Vous ne pouvez pas désactiver votre propre compte." };

  const retireAdmin = membre.user.role === "ADMIN" && (nouveauRole !== "ADMIN" || d.statut !== "ACTIF");
  if (retireAdmin && (await estDernierAdministrateurActif(membre.userId))) return { erreur: MESSAGE_DERNIER_ADMIN };

  try {
    await prisma.$transaction([
      prisma.user.update({ where: { id: membre.userId }, data: { email: d.email, role: nouveauRole } }),
      prisma.membre.update({
        where: { id: membre.id },
        data: {
          prenom: d.prenom,
          nom: d.nom,
          telephone: d.telephone || null,
          categorie: d.categorie,
          statut: d.statut,
          ...adresse,
          organisation: d.organisation || null,
        },
      }),
    ]);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { erreur: "Ce courriel est déjà utilisé par un autre compte." };
    }
    throw e;
  }

  const cible = { type: "membre", id: membre.id, libelle: `${d.prenom} ${d.nom}` };
  if (nouveauRole !== membre.user.role) {
    await journaliser(session, "membre.role", cible, { avant: membre.user.role, apres: nouveauRole });
  }
  if (d.statut !== membre.statut) {
    await journaliser(session, "membre.statut", cible, { avant: membre.statut, apres: d.statut });
  }
  const champs = [
    d.prenom !== membre.prenom || d.nom !== membre.nom ? "nom" : null,
    d.email !== membre.user.email ? "courriel" : null,
    (d.telephone || null) !== membre.telephone ? "téléphone" : null,
    d.categorie !== membre.categorie ? "catégorie" : null,
    // Seul le nom du champ est journalisé : l'adresse est une donnée personnelle.
    (["adresseLigne1", "adresseLigne2", "ville", "region", "codePostal", "pays"] as const).some((c) => adresse[c] !== membre[c])
      ? "adresse"
      : null,
  ].filter(Boolean);
  if (champs.length > 0) await journaliser(session, "membre.modifie", cible, { champs: champs.join(", ") });

  // Notifications au membre (sécurité de son compte et statut de son adhésion).
  if (d.email !== membre.user.email) notifierCourrielModifie(membre.user.email, d.email, d.prenom);
  if (nouveauRole !== membre.user.role) notifierRoleModifie(d.email, d.prenom, nouveauRole);
  if (d.statut !== membre.statut) notifierStatutModifie(d.email, d.prenom, d.statut);

  revaliderMembres(membre.id);
  redirect("/membres/administration?message=membre-modifie");
}

export async function supprimerMembreAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("membres.supprimer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Membre introuvable." };
  if (formData.get("confirmation") !== "oui") {
    return { erreur: "Cochez la case de confirmation pour supprimer ce membre." };
  }

  const membre = await prisma.membre.findUnique({
    where: { id: id.data },
    select: { id: true, userId: true, prenom: true, nom: true, user: { select: { email: true } } },
  });
  if (!membre) return { erreur: "Membre introuvable (déjà supprimé ?)." };
  if (membre.userId === session.user.id) return { erreur: "Vous ne pouvez pas supprimer votre propre compte." };
  if (await estDernierAdministrateurActif(membre.userId)) return { erreur: MESSAGE_DERNIER_ADMIN };

  await prisma.$transaction([
    // Les contenus rédigés ou téléversés par ce membre sont rattachés à l'administrateur qui supprime.
    prisma.article.updateMany({ where: { authorId: membre.userId }, data: { authorId: session.user.id } }),
    prisma.document.updateMany({ where: { uploadedById: membre.userId }, data: { uploadedById: session.user.id } }),
    // Supprime le compte ; le profil, les postes au C.A. et les cotisations suivent (cascade).
    prisma.user.delete({ where: { id: membre.userId } }),
  ]);

  await journaliser(
    session,
    "membre.supprime",
    { type: "membre", id: membre.id, libelle: `${membre.prenom} ${membre.nom}` },
    { courriel: membre.user.email },
  );
  revaliderMembres();
  redirect("/membres/administration?message=membre-supprime");
}
