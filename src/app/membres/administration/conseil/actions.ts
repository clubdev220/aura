"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerPermission } from "@/lib/autorisation";
import { LIBELLES_POSTE, ORDRE_POSTES } from "@/lib/contenu";
import type { PosteCA } from "@/generated/prisma/client";
import { journaliser } from "@/lib/journal";
import type { EtatFormulaire } from "@/lib/contenu";
import { analyserDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { notifierPosteConseil } from "@/lib/notifications";

const schemaId = z.string().trim().min(1).max(50);

const schemaDates = z
  .object({
    mandatDebut: z
      .string()
      .transform((v) => analyserDate(v))
      .refine((d): d is Date => d !== null, "Date de début de mandat invalide."),
    mandatFinSaisie: z.string(),
  })
  .transform((d) => ({ mandatDebut: d.mandatDebut, mandatFin: d.mandatFinSaisie ? analyserDate(d.mandatFinSaisie, true) : null, saisie: d.mandatFinSaisie }))
  .refine((d) => !d.saisie || d.mandatFin !== null, "Date de fin de mandat invalide.")
  .refine((d) => !d.mandatFin || d.mandatFin >= d.mandatDebut, "La fin du mandat doit être postérieure à son début.");

const schemaAttribution = z.object({
  membreId: z.string({ error: "Choisissez un membre." }).trim().min(1, "Choisissez un membre.").max(50),
  poste: z.enum(ORDRE_POSTES as [PosteCA, ...PosteCA[]], { error: "Poste invalide." }),
});

function lireDates(formData: FormData) {
  return schemaDates.safeParse({
    mandatDebut: String(formData.get("mandatDebut") ?? ""),
    mandatFinSaisie: String(formData.get("mandatFin") ?? ""),
  });
}

function revaliderConseil() {
  revalidatePath("/conseil");
  revalidatePath("/membres");
  revalidatePath("/membres/annuaire");
  revalidatePath("/membres/administration/conseil");
}

export async function attribuerPosteAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("conseil.gerer");
  const attribution = schemaAttribution.safeParse({ membreId: formData.get("membreId"), poste: formData.get("poste") });
  if (!attribution.success) return { erreur: attribution.error.issues[0].message };
  const dates = lireDates(formData);
  if (!dates.success) return { erreur: dates.error.issues[0].message };

  const membre = await prisma.membre.findUnique({ where: { id: attribution.data.membreId }, select: { id: true, prenom: true, nom: true } });
  if (!membre) return { erreur: "Membre introuvable." };

  await prisma.roleCA.create({
    data: {
      membreId: membre.id,
      poste: attribution.data.poste,
      mandatDebut: dates.data.mandatDebut,
      mandatFin: dates.data.mandatFin,
    },
  });

  notifierPosteConseil(membre.id, attribution.data.poste, "attribue");
  await journaliser(session, "conseil.attribue", { type: "membre", id: membre.id, libelle: `${membre.prenom} ${membre.nom}` }, { poste: LIBELLES_POSTE[attribution.data.poste] });
  revaliderConseil();
  redirect("/membres/administration/conseil?message=poste-attribue");
}

export async function modifierMandatAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("conseil.gerer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Mandat introuvable." };
  const dates = lireDates(formData);
  if (!dates.success) return { erreur: dates.error.issues[0].message };

  const { count } = await prisma.roleCA.updateMany({
    where: { id: id.data },
    data: { mandatDebut: dates.data.mandatDebut, mandatFin: dates.data.mandatFin },
  });
  if (count === 0) return { erreur: "Mandat introuvable." };

  await journaliser(session, "conseil.modifie", { type: "mandat", id: id.data });
  revaliderConseil();
  redirect("/membres/administration/conseil?message=poste-modifie");
}

export async function terminerMandatAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("conseil.gerer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Mandat introuvable." };

  const maintenant = new Date();
  const role = await prisma.roleCA.findUnique({ where: { id: id.data } });
  if (!role) return { erreur: "Mandat introuvable." };
  if (role.mandatFin && role.mandatFin <= maintenant) return { erreur: "Ce mandat est déjà terminé." };

  await prisma.roleCA.update({
    where: { id: role.id },
    data: { mandatFin: role.mandatDebut > maintenant ? role.mandatDebut : maintenant },
  });

  notifierPosteConseil(role.membreId, role.poste, "termine");
  await journaliser(session, "conseil.termine", { type: "mandat", id: role.id }, { poste: LIBELLES_POSTE[role.poste] });
  revaliderConseil();
  redirect("/membres/administration/conseil?message=poste-termine");
}

export async function retirerPosteAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("conseil.gerer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Mandat introuvable." };

  const { count } = await prisma.roleCA.deleteMany({ where: { id: id.data } });
  if (count === 0) return { erreur: "Mandat introuvable (déjà retiré ?)." };
  await journaliser(session, "conseil.retire", { type: "mandat", id: id.data });

  revaliderConseil();
  redirect("/membres/administration/conseil?message=poste-supprime");
}
