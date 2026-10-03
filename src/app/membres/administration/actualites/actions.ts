"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerPermission } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { slugifier, type EtatFormulaire } from "@/lib/contenu";
import { prisma } from "@/lib/prisma";
import { notifierAnnonce } from "@/lib/notifications";

const schemaArticle = z.object({
  titre: z.string().trim().min(3, "Le titre doit contenir au moins 3 caractères.").max(200, "Titre trop long (200 caractères max)."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80, "Adresse trop longue (80 caractères max).")
    .refine((v) => v === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), {
      message: "L'adresse ne peut contenir que des lettres minuscules sans accents, des chiffres et des tirets.",
    }),
  resume: z.string().trim().max(300, "Résumé trop long (300 caractères max)."),
  contenu: z.string().trim().min(1, "Le contenu est requis.").max(50000, "Contenu trop long."),
  visibilite: z.enum(["PUBLIC", "MEMBRES", "ADMIN"], { error: "Visibilité invalide." }),
  statut: z.enum(["BROUILLON", "PUBLIE"], { error: "Statut invalide." }),
});

const schemaId = z.string().trim().min(1).max(50);

function lireFormulaire(formData: FormData) {
  return schemaArticle.safeParse({
    titre: formData.get("titre") ?? "",
    slug: formData.get("slug") ?? "",
    resume: formData.get("resume") ?? "",
    contenu: formData.get("contenu") ?? "",
    visibilite: formData.get("visibilite"),
    statut: formData.get("statut"),
  });
}

/** Retourne une adresse unique (ajoute -2, -3… si nécessaire). */
async function slugDisponible(base: string, exclureId?: string): Promise<string> {
  const racine = base || "actualite";
  for (let i = 1; i < 100; i++) {
    const candidat = i === 1 ? racine : `${racine}-${i}`;
    const existant = await prisma.article.findUnique({ where: { slug: candidat }, select: { id: true } });
    if (!existant || existant.id === exclureId) return candidat;
  }
  return `${racine}-${Date.now()}`;
}

function revaliderActualites(slug?: string | null) {
  revalidatePath("/actualites");
  if (slug) revalidatePath(`/actualites/${slug}`);
  revalidatePath("/membres");
  revalidatePath("/membres/actualites");
  revalidatePath("/membres/administration/actualites");
}

export async function creerArticleAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("actualites.gerer");
  const resultat = lireFormulaire(formData);
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const d = resultat.data;

  if (d.slug) {
    const pris = await prisma.article.findUnique({ where: { slug: d.slug }, select: { id: true } });
    if (pris) return { erreur: "Cette adresse est déjà utilisée par une autre actualité." };
  }
  const slug = d.slug || (await slugDisponible(slugifier(d.titre)));

  const article = await prisma.article.create({
    data: {
      titre: d.titre,
      slug,
      resume: d.resume || null,
      contenu: d.contenu,
      visibilite: d.visibilite,
      statut: d.statut,
      publishedAt: new Date(),
      authorId: session.user.id,
    },
  });

  if (formData.get("notifier") === "oui" && d.statut === "PUBLIE" && d.visibilite !== "ADMIN") {
    notifierAnnonce("actualites", { titre: d.titre, resume: d.resume || `${d.contenu.slice(0, 280)}${d.contenu.length > 280 ? "…" : ""}`, chemin: `/actualites/${article.slug ?? article.id}` });
  }
  await journaliser(session, "article.cree", { type: "article", id: article.id, libelle: article.titre }, { statut: d.statut, visibilite: d.visibilite });
  revaliderActualites(article.slug);
  redirect("/membres/administration/actualites?message=article-cree");
}

export async function modifierArticleAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("actualites.gerer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Actualité introuvable." };
  const resultat = lireFormulaire(formData);
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const d = resultat.data;

  const existant = await prisma.article.findUnique({ where: { id: id.data } });
  if (!existant) return { erreur: "Actualité introuvable." };

  if (d.slug) {
    const pris = await prisma.article.findUnique({ where: { slug: d.slug }, select: { id: true } });
    if (pris && pris.id !== existant.id) return { erreur: "Cette adresse est déjà utilisée par une autre actualité." };
  }
  const slug = d.slug || existant.slug || (await slugDisponible(slugifier(d.titre), existant.id));

  await prisma.article.update({
    where: { id: existant.id },
    data: {
      titre: d.titre,
      slug,
      resume: d.resume || null,
      contenu: d.contenu,
      visibilite: d.visibilite,
      statut: d.statut,
      // La date de publication est fixée au moment où le brouillon est publié.
      ...(existant.statut === "BROUILLON" && d.statut === "PUBLIE" ? { publishedAt: new Date() } : {}),
    },
  });

  if (formData.get("notifier") === "oui" && existant.statut === "BROUILLON" && d.statut === "PUBLIE" && d.visibilite !== "ADMIN") {
    notifierAnnonce("actualites", { titre: d.titre, resume: d.resume || `${d.contenu.slice(0, 280)}${d.contenu.length > 280 ? "…" : ""}`, chemin: `/actualites/${slug}` });
  }
  await journaliser(session, "article.modifie", { type: "article", id: existant.id, libelle: d.titre }, { statut: d.statut, visibilite: d.visibilite });
  revaliderActualites(existant.slug);
  if (slug !== existant.slug) revaliderActualites(slug);
  redirect("/membres/administration/actualites?message=article-modifie");
}

export async function supprimerArticleAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("actualites.gerer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Actualité introuvable." };

  const existant = await prisma.article.findUnique({ where: { id: id.data }, select: { id: true, slug: true, titre: true } });
  if (!existant) return { erreur: "Actualité introuvable (déjà supprimée ?)." };

  await prisma.article.delete({ where: { id: existant.id } });
  await journaliser(session, "article.supprime", { type: "article", id: existant.id, libelle: existant.titre });
  revaliderActualites(existant.slug);
  redirect("/membres/administration/actualites?message=article-supprime");
}
