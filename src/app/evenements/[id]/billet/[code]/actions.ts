"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigerPermission, type EtatFormulaire } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { prisma } from "@/lib/prisma";

const schemaId = z.string().trim().min(1).max(50);

/** Validation du billet à l'entrée : un seul scan, puis le billet est marqué utilisé. */
export async function validerBilletAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.gerer");
  const id = schemaId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Billet introuvable." };

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({
    where: { id: id.data },
    select: {
      id: true,
      prenom: true,
      nom: true,
      code: true,
      statut: true,
      utiliseeLe: true,
      evenementId: true,
      evenement: { select: { titre: true } },
    },
  });
  if (!inscription) return { erreur: "Billet introuvable." };
  if (inscription.statut === "ANNULEE") return { erreur: "Ce billet a été annulé : l'entrée est refusée." };
  if (inscription.statut !== "PAYEE") return { erreur: "Le paiement de ce billet n'est pas encore confirmé." };
  if (inscription.utiliseeLe) return { erreur: "Ce billet a déjà été scanné : l'entrée est refusée." };

  const maintenant = new Date();
  const resultat = await prisma.inscriptionPubliqueEvenement.updateMany({
    where: { id: inscription.id, statut: "PAYEE", utiliseeLe: null },
    data: { utiliseeLe: maintenant },
  });
  if (resultat.count === 0) {
    return { erreur: "Ce billet vient d'être utilisé sur un autre appareil. Vérifiez à l'accueil." };
  }

  await journaliser(session, "evenement.billet.utilise", {
    type: "inscription-publique",
    id: inscription.id,
    libelle: `${inscription.prenom} ${inscription.nom} — ${inscription.evenement.titre}`,
  }, { code: inscription.code });

  revalidatePath(`/evenements/${inscription.evenementId}/billet/${inscription.code}`);
  revalidatePath(`/membres/administration/evenements/${inscription.evenementId}`);
  return { succes: `Entrée validée pour ${inscription.prenom} ${inscription.nom}.` };
}
