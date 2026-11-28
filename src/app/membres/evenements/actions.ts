"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sessionMembre, visibilitesAutorisees } from "@/lib/autorisation";
import { ouvertAuxMembres } from "@/lib/evenements";
import { enregistrerInscription, membreDeSession } from "@/lib/inscriptions";
import { prisma } from "@/lib/prisma";

export type EtatParticipation = { erreur?: string; inscrit?: boolean } | undefined;

/**
 * « Je participe » (événement ouvert aux membres, sans formule) : crée un billet gratuit avec code QR,
 * envoyé par courriel, ou annule la participation du membre connecté.
 */
export async function basculerParticipationAction(_etat: EtatParticipation, formData: FormData): Promise<EtatParticipation> {
  const session = await sessionMembre();
  if (!session) return { erreur: "Connexion requise." };
  const id = z.string().trim().min(1).max(50).safeParse(formData.get("evenementId"));
  if (!id.success) return { erreur: "Événement introuvable." };

  const membre = await membreDeSession(session);
  if (!membre) return { erreur: "Seuls les membres actifs peuvent s’inscrire." };

  const maintenant = new Date();
  const evenement = await prisma.evenement.findFirst({
    where: {
      id: id.data,
      visibilite: { in: visibilitesAutorisees(session) },
      OR: [{ dateFin: { gte: maintenant } }, { dateFin: null, dateDebut: { gte: maintenant } }],
    },
    include: { formules: { where: { actif: true } } },
  });
  if (!evenement) return { erreur: "Cet événement n’est plus ouvert aux inscriptions." };

  const existante = await prisma.inscriptionPubliqueEvenement.findFirst({
    where: { evenementId: evenement.id, membreId: membre.id, statut: { not: "ANNULEE" } },
    select: { id: true, placesHorsFormule: true, utiliseeLe: true },
  });

  const revalider = () => {
    revalidatePath("/membres/evenements");
    revalidatePath("/membres");
    revalidatePath(`/evenements/${evenement.id}`);
    revalidatePath("/membres/administration/inscriptions");
    revalidatePath(`/membres/administration/inscriptions/${evenement.id}`);
  };

  if (existante) {
    if (existante.placesHorsFormule === 0) return { erreur: "Votre réservation se gère depuis la page de l’événement." };
    if (existante.utiliseeLe) return { erreur: "Votre entrée a déjà été enregistrée." };
    await prisma.inscriptionPubliqueEvenement.update({ where: { id: existante.id }, data: { statut: "ANNULEE", annuleeLe: new Date() } });
    revalider();
    return { inscrit: false };
  }

  // « Je participe » ne concerne que les événements ouverts aux membres et sans formule (gratuits).
  if (!ouvertAuxMembres(evenement.modeInscription) || evenement.formules.length > 0) {
    return { erreur: "Les inscriptions à cet événement se font depuis la page de l’événement." };
  }
  if (evenement.dateLimiteInscription && evenement.dateLimiteInscription < maintenant) {
    return { erreur: "La date limite d’inscription est dépassée." };
  }

  const resultat = await enregistrerInscription({
    evenement,
    identite: { prenom: membre.prenom, nom: membre.nom, courriel: membre.courriel, telephone: membre.telephone, message: null },
    tarif: membre.tarif,
    membreId: membre.id,
    quantites: {},
    participationSimple: true,
  });
  if ("erreur" in resultat) return { erreur: resultat.erreur };
  revalider();
  return { inscrit: true };
}
