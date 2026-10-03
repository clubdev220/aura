"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerAdmin } from "@/lib/autorisation";
import { PLAN_NB_ANNEES, type EtatFormulaire } from "@/lib/contenu";
import { analyserDateHeure } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

const schemaEvenement = z
  .object({
    titre: z.string().trim().min(3, "Le titre doit contenir au moins 3 caractères.").max(200, "Titre trop long (200 caractères max)."),
    description: z.string().trim().min(1, "La description est requise.").max(20000, "Description trop longue."),
    dateDebut: z
      .string()
      .transform((v) => analyserDateHeure(v))
      .refine((d): d is Date => d !== null, "Date de début invalide."),
    dateFin: z
      .string()
      .transform((v) => (v ? analyserDateHeure(v) : null))
      .refine((d) => d === null || !Number.isNaN(d.getTime()), "Date de fin invalide."),
    dateFinSaisie: z.string(),
    lieu: z.string().trim().max(200, "Lieu trop long (200 caractères max)."),
    anneePlan: z
      .string()
      .transform((v) => (v ? Number(v) : null))
      .refine(
        (n) => n === null || (Number.isInteger(n) && n >= 1 && n <= PLAN_NB_ANNEES),
        `L'année du plan doit être comprise entre 1 et ${PLAN_NB_ANNEES}.`,
      ),
    visibilite: z.enum(["PUBLIC", "MEMBRES", "ADMIN"], { error: "Visibilité invalide." }),
  })
  .refine((d) => !d.dateFinSaisie || d.dateFin !== null, { message: "Date de fin invalide.", path: ["dateFin"] })
  .refine((d) => !d.dateFin || d.dateFin >= d.dateDebut, {
    message: "La date de fin doit être postérieure à la date de début.",
    path: ["dateFin"],
  });

const schemaId = z.string().trim().min(1).max(50);

function lireFormulaire(formData: FormData) {
  const dateFin = String(formData.get("dateFin") ?? "");
  return schemaEvenement.safeParse({
    titre: formData.get("titre") ?? "",
    description: formData.get("description") ?? "",
    dateDebut: String(formData.get("dateDebut") ?? ""),
    dateFin,
    dateFinSaisie: dateFin,
    lieu: formData.get("lieu") ?? "",
    anneePlan: String(formData.get("anneePlan") ?? ""),
    visibilite: formData.get("visibilite"),
  });
}

function revaliderEvenements() {
  revalidatePath("/evenements");
  revalidatePath("/membres");
  revalidatePath("/membres/evenements");
  revalidatePath("/membres/administration/evenements");
}

export async function creerEvenementAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  await exigerAdmin();
  const resultat = lireFormulaire(formData);
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const d = resultat.data;

  await prisma.evenement.create({
    data: {
      titre: d.titre,
      description: d.description,
      dateDebut: d.dateDebut,
      dateFin: d.dateFin,
      lieu: d.lieu || null,
      anneePlan: d.anneePlan,
      visibilite: d.visibilite,
    },
  });

  revaliderEvenements();
  redirect("/membres/administration/evenements?message=evenement-cree");
}

export async function modifierEvenementAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  await exigerAdmin();
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Événement introuvable." };
  const resultat = lireFormulaire(formData);
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const d = resultat.data;

  const existant = await prisma.evenement.findUnique({ where: { id: id.data }, select: { id: true } });
  if (!existant) return { erreur: "Événement introuvable." };

  await prisma.evenement.update({
    where: { id: existant.id },
    data: {
      titre: d.titre,
      description: d.description,
      dateDebut: d.dateDebut,
      dateFin: d.dateFin,
      lieu: d.lieu || null,
      anneePlan: d.anneePlan,
      visibilite: d.visibilite,
    },
  });

  revaliderEvenements();
  redirect("/membres/administration/evenements?message=evenement-modifie");
}

export async function supprimerEvenementAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  await exigerAdmin();
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Événement introuvable." };

  const { count } = await prisma.evenement.deleteMany({ where: { id: id.data } });
  if (count === 0) return { erreur: "Événement introuvable (déjà supprimé ?)." };

  revaliderEvenements();
  redirect("/membres/administration/evenements?message=evenement-supprime");
}
