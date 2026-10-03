"use server";

// Actions ajoutées à l'étape 4 : modification et suppression d'un membre.
// (Les actions historiques de création/désactivation restent dans ../actions.ts.)

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { exigerAdmin } from "@/lib/autorisation";
import type { EtatFormulaire } from "@/lib/contenu";
import { prisma } from "@/lib/prisma";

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
  statut: z.enum(["ACTIF", "INACTIF"], { error: "Statut invalide." }),
  role: z.enum(["ADMIN", "MEMBRE"], { error: "Rôle invalide." }),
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
  const session = await exigerAdmin();
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Membre introuvable." };
  const resultat = schemaMembre.safeParse({
    prenom: formData.get("prenom") ?? "",
    nom: formData.get("nom") ?? "",
    email: formData.get("email") ?? "",
    telephone: formData.get("telephone") ?? "",
    categorie: formData.get("categorie"),
    statut: formData.get("statut"),
    role: formData.get("role"),
  });
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const d = resultat.data;

  const membre = await prisma.membre.findUnique({ where: { id: id.data }, include: { user: { select: { id: true, role: true } } } });
  if (!membre) return { erreur: "Membre introuvable." };

  const estSoiMeme = membre.userId === session.user.id;
  if (estSoiMeme && d.role !== "ADMIN") return { erreur: "Vous ne pouvez pas retirer vos propres droits d'administrateur." };
  if (estSoiMeme && d.statut !== "ACTIF") return { erreur: "Vous ne pouvez pas désactiver votre propre compte." };

  try {
    await prisma.$transaction([
      prisma.user.update({ where: { id: membre.userId }, data: { email: d.email, role: d.role } }),
      prisma.membre.update({
        where: { id: membre.id },
        data: { prenom: d.prenom, nom: d.nom, telephone: d.telephone || null, categorie: d.categorie, statut: d.statut },
      }),
    ]);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { erreur: "Ce courriel est déjà utilisé par un autre compte." };
    }
    throw e;
  }

  revaliderMembres(membre.id);
  redirect("/membres/administration?message=membre-modifie");
}

export async function supprimerMembreAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerAdmin();
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Membre introuvable." };
  if (formData.get("confirmation") !== "oui") {
    return { erreur: "Cochez la case de confirmation pour supprimer ce membre." };
  }

  const membre = await prisma.membre.findUnique({ where: { id: id.data }, select: { id: true, userId: true } });
  if (!membre) return { erreur: "Membre introuvable (déjà supprimé ?)." };
  if (membre.userId === session.user.id) return { erreur: "Vous ne pouvez pas supprimer votre propre compte." };

  await prisma.$transaction([
    // Les contenus rédigés ou téléversés par ce membre sont rattachés à l'administrateur qui supprime.
    prisma.article.updateMany({ where: { authorId: membre.userId }, data: { authorId: session.user.id } }),
    prisma.document.updateMany({ where: { uploadedById: membre.userId }, data: { uploadedById: session.user.id } }),
    // Supprime le compte ; le profil, les postes au C.A. et les cotisations suivent (cascade).
    prisma.user.delete({ where: { id: membre.userId } }),
  ]);

  revaliderMembres();
  redirect("/membres/administration?message=membre-supprime");
}
