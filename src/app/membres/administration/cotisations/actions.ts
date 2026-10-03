"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { MESSAGE_ACCES_REFUSE, sessionAvec, type EtatFormulaire } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";

const cotisationSchema = z.object({
  membreId: z.string().min(1, "Membre requis.").max(64),
  annee: z.coerce
    .number("Année invalide.")
    .int("Année invalide.")
    .min(2000, "Année invalide.")
    .max(2100, "Année invalide."),
  montant: z
    .string()
    .trim()
    .transform((v) => (v === "" ? "0" : v.replace(",", ".")))
    .pipe(z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, "Montant invalide (ex. 50 ou 50,00).")),
  statut: z.enum(["PAYEE", "EN_ATTENTE", "EN_RETARD"], "Statut invalide."),
});

export async function enregistrerCotisationAction(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const session = await sessionAvec("cotisations.gerer");
  if (!session) return { erreur: MESSAGE_ACCES_REFUSE };

  const resultat = cotisationSchema.safeParse({
    membreId: formData.get("membreId") ?? "",
    annee: formData.get("annee") ?? "",
    montant: formData.get("montant") ?? "",
    statut: formData.get("statut") ?? "EN_ATTENTE",
  });
  if (!resultat.success) {
    return { erreur: resultat.error.issues[0]?.message ?? "Champs invalides." };
  }
  const { membreId, annee, montant, statut } = resultat.data;

  const membre = await prisma.membre.findUnique({ where: { id: membreId }, select: { id: true, prenom: true, nom: true } });
  if (!membre) return { erreur: "Membre introuvable." };

  const existante = await prisma.cotisation.findUnique({
    where: { membreId_annee: { membreId, annee } },
    select: { statut: true, datePaiement: true },
  });

  // On conserve la date de paiement d'origine si la cotisation était déjà payée.
  const datePaiement =
    statut !== "PAYEE"
      ? null
      : existante?.statut === "PAYEE" && existante.datePaiement
        ? existante.datePaiement
        : new Date();

  await prisma.cotisation.upsert({
    where: { membreId_annee: { membreId, annee } },
    create: { membreId, annee, montant, statut, datePaiement },
    update: { montant, statut, datePaiement },
  });

  await journaliser(
    session,
    "cotisation.enregistree",
    { type: "membre", id: membre.id, libelle: `${membre.prenom} ${membre.nom}` },
    { annee, montant, avant: existante?.statut ?? "aucune", apres: statut },
  );
  revalidatePath("/membres/administration/cotisations");
  revalidatePath("/membres");
  return { succes: "Cotisation enregistrée." };
}
