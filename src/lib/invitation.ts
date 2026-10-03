// Lien d'invitation : permet à un nouveau membre (ou à un membre qui a perdu l'accès) de choisir
// lui-même son mot de passe. Il réutilise les jetons de réinitialisation (haché en base, usage unique).

import { DUREE_INVITATION_JOURS } from "@/lib/adhesion";
import { courrielInvitation, envoyerCourriel } from "@/lib/email";
import { genererJeton, hacherJeton } from "@/lib/mot-de-passe";
import { prisma } from "@/lib/prisma";

function urlDeBase(): string {
  const base = process.env.AUTH_URL;
  try {
    return base ? new URL(base).origin : "http://localhost:3000";
  } catch {
    return "http://localhost:3000";
  }
}

/**
 * Crée un lien d'invitation valable DUREE_INVITATION_JOURS jours (les anciens liens non utilisés
 * sont annulés) et l'envoie par courriel. Renvoie le lien et l'état de l'envoi : sans SMTP, le lien
 * doit être transmis au membre par l'administrateur.
 */
export async function creerInvitation(userId: string, destinataire: { courriel: string; prenom: string }) {
  const jeton = genererJeton();
  await prisma.$transaction([
    prisma.jetonReinitialisation.deleteMany({ where: { userId, utiliseLe: null } }),
    prisma.jetonReinitialisation.create({
      data: {
        userId,
        hashJeton: hacherJeton(jeton),
        expireLe: new Date(Date.now() + DUREE_INVITATION_JOURS * 24 * 60 * 60 * 1000),
      },
    }),
  ]);
  const lien = `${urlDeBase()}/connexion/reinitialiser?invitation=1&jeton=${encodeURIComponent(jeton)}`;

  let envoye = false;
  try {
    const { sujet, texte, html } = courrielInvitation(destinataire.prenom, lien, DUREE_INVITATION_JOURS);
    envoye = await envoyerCourriel({ a: destinataire.courriel, type: "compte.invitation", sujet, texte, html });
  } catch (e) {
    console.error("Invitation : échec de l'envoi du courriel", e);
  }
  return { lien, envoye };
}
