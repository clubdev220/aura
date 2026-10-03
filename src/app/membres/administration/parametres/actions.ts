"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigerPermission, type EtatFormulaire } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { ecrireParametre } from "@/lib/parametres";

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
