"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigerPermission, type EtatFormulaire } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { ecrireParametre } from "@/lib/parametres";
import { formaterMontant } from "@/lib/cotisations";

const schemaInstructions = z
  .string()
  .trim()
  .min(10, "Le texte est trop court (10 caractères au minimum).")
  .max(2000, "Le texte est trop long (2 000 caractères au maximum).");

export async function enregistrerInstructionsAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("parametres.gerer");
  const resultat = schemaInstructions.safeParse(formData.get("instructionsPaiement") ?? "");
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };

  await ecrireParametre("instructionsPaiement", resultat.data);
  await journaliser(session, "parametre.modifie", { type: "parametre", libelle: "Instructions de paiement" });
  revalidatePath("/membres/administration/parametres");
  return { succes: "Les instructions de paiement ont été enregistrées." };
}

export async function enregistrerInstructionsEvenementAction(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const session = await exigerPermission("parametres.gerer");
  const resultat = schemaInstructions.safeParse(formData.get("instructionsPaiementEvenement") ?? "");
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };

  await ecrireParametre("instructionsPaiementEvenement", resultat.data);
  await journaliser(session, "parametre.modifie", {
    type: "parametre",
    libelle: "Instructions de paiement des événements",
  });
  revalidatePath("/membres/administration/parametres");
  return { succes: "Les instructions de paiement des événements ont été enregistrées." };
}

const montant = z
  .string()
  .trim()
  .transform((v) => v.replace(",", ".").replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{1,6}(\.\d{1,2})?$/, "Montant invalide (ex. 50 ou 150,00)."));

const schemaCotisations = z.object({
  montantIndividuel: montant,
  montantEntrepreneur: montant,
  montantPartenaire: montant,
  delaiGraceJours: z.coerce.number("Délai invalide.").int("Délai invalide.").min(0, "Délai invalide.").max(365, "Délai trop long (365 jours max)."),
});

export async function enregistrerParametresCotisationsAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("parametres.gerer");
  const r = schemaCotisations.safeParse({
    montantIndividuel: formData.get("montantIndividuel") ?? "",
    montantEntrepreneur: formData.get("montantEntrepreneur") ?? "",
    montantPartenaire: formData.get("montantPartenaire") ?? "",
    delaiGraceJours: formData.get("delaiGraceJours") ?? "",
  });
  if (!r.success) return { erreur: r.error.issues[0].message };

  await Promise.all([
    ecrireParametre("montantIndividuel", r.data.montantIndividuel),
    ecrireParametre("montantEntrepreneur", r.data.montantEntrepreneur),
    ecrireParametre("montantPartenaire", r.data.montantPartenaire),
    ecrireParametre("delaiGraceJours", String(r.data.delaiGraceJours)),
  ]);
  await journaliser(session, "parametre.modifie", { type: "parametre", libelle: "Montants et délai de grâce" }, {
    individuel: formaterMontant(r.data.montantIndividuel),
    entrepreneur: formaterMontant(r.data.montantEntrepreneur),
    partenaire: formaterMontant(r.data.montantPartenaire),
    delai: `${r.data.delaiGraceJours} jours`,
  });
  revalidatePath("/membres/administration/parametres");
  revalidatePath("/membres/administration/cotisations");
  return { succes: "Les montants et le délai de grâce ont été enregistrés. Ils s'appliquent aux prochaines cotisations créées." };
}
