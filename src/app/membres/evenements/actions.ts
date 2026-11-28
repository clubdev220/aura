"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sessionMembre, visibilitesAutorisees } from "@/lib/autorisation";
import { ouvertAuxMembres } from "@/lib/evenements";
import { placesPrises } from "@/lib/inscriptions";
import { prisma } from "@/lib/prisma";
import { notifierInscriptionEvenement } from "@/lib/notifications";

export type EtatParticipation = { erreur?: string; inscrit?: boolean } | undefined;

/** Inscrit le membre connecté à un événement à venir, ou annule son inscription. */
export async function basculerParticipationAction(_etat: EtatParticipation, formData: FormData): Promise<EtatParticipation> {
  const session = await sessionMembre();
  if (!session) return { erreur: "Connexion requise." };
  const id = z.string().trim().min(1).max(50).safeParse(formData.get("evenementId"));
  if (!id.success) return { erreur: "Événement introuvable." };

  const membre = await prisma.membre.findUnique({ where: { userId: session.user.id }, select: { id: true, statut: true } });
  if (!membre || membre.statut !== "ACTIF") return { erreur: "Seuls les membres actifs peuvent s’inscrire." };

  const maintenant = new Date();
  const evenement = await prisma.evenement.findFirst({
    where: {
      id: id.data,
      visibilite: { in: visibilitesAutorisees(session) },
      OR: [{ dateFin: { gte: maintenant } }, { dateFin: null, dateDebut: { gte: maintenant } }],
    },
    select: {
      id: true,
      modeInscription: true,
      capacite: true,
      dateLimiteInscription: true,
      _count: { select: { formules: { where: { actif: true } } } },
    },
  });
  if (!evenement) return { erreur: "Cet événement n’est plus ouvert aux inscriptions." };

  const cle = { evenementId_membreId: { evenementId: evenement.id, membreId: membre.id } };
  const existante = await prisma.inscriptionEvenement.findUnique({ where: cle, select: { id: true } });
  if (!existante) {
    // « Je participe » ne concerne que les événements ouverts aux membres et sans formule (gratuits).
    if (!ouvertAuxMembres(evenement.modeInscription) || evenement._count.formules > 0) {
      return { erreur: "Les inscriptions à cet événement se font depuis la page de l’événement." };
    }
    if (evenement.dateLimiteInscription && evenement.dateLimiteInscription < maintenant) {
      return { erreur: "La date limite d’inscription est dépassée." };
    }
    if (evenement.capacite && (await placesPrises(evenement.id)) >= evenement.capacite) {
      return { erreur: "L’événement est complet." };
    }
  }
  if (existante) {
    await prisma.inscriptionEvenement.delete({ where: cle });
  } else {
    await prisma.inscriptionEvenement.upsert({ where: cle, create: { evenementId: evenement.id, membreId: membre.id }, update: {} });
  }

  revalidatePath("/membres/evenements");
  revalidatePath("/membres");
  revalidatePath(`/membres/administration/evenements/${evenement.id}`);
  revalidatePath(`/membres/administration/inscriptions/${evenement.id}`);
  revalidatePath("/membres/administration/evenements");
  if (!existante) notifierInscriptionEvenement(membre.id, evenement.id);
  return { inscrit: !existante };
}
