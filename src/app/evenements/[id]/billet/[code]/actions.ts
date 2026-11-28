"use server";

import { z } from "zod";
import { validerEntreeParId } from "@/lib/accueil";
import { exigerPermission, type EtatFormulaire } from "@/lib/autorisation";

const schemaId = z.string().trim().min(1).max(50);

/** Validation du billet à l'entrée depuis la page du billet : un seul passage par billet. */
export async function validerBilletAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.accueil");
  const id = schemaId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Billet introuvable." };
  const r = await validerEntreeParId(session, id.data);
  if (r.etat === "ok") return { succes: `Entrée validée pour ${r.nom}.` };
  return { erreur: r.etat === "paiement" ? `Paiement non reçu (${r.montant}) : encaissez-le depuis l’écran d’accueil.` : r.message };
}
