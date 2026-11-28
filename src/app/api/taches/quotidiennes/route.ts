// Tâche quotidienne (appelée chaque matin par cron) : rappels et avis de retard des cotisations,
// rappels des événements du lendemain, résumé interne des nouveaux retards.
//   curl -fsS -X POST -H "Authorization: Bearer $TACHES_SECRET" https://…/api/taches/quotidiennes

import { timingSafeEqual } from "node:crypto";
import { urlBillet } from "@/lib/billets";
import { delaiGraceJours, formaterMontant, marquerRetards } from "@/lib/cotisations";
import { envoyerRappelCotisation, envoyerRappelEvenement, envoyerResumeRetards } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

const JOUR = 24 * 60 * 60 * 1000;
/** Le rappel part ce nombre de jours avant la fin du délai de grâce. */
const RAPPEL_AVANT_JOURS = 7;

function autorise(request: Request): boolean {
  const secret = process.env.TACHES_SECRET;
  const recu = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || secret.length < 32) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(recu);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!process.env.TACHES_SECRET) return Response.json({ erreur: "TACHES_SECRET n'est pas configuré." }, { status: 503 });
  if (!autorise(request)) return Response.json({ erreur: "Non autorisé." }, { status: 401 });

  const maintenant = Date.now();
  const bilan = { rappelsCotisation: 0, avisRetard: 0, rappelsEvenement: 0, echecs: 0 };
  const essayer = async (envoi: () => Promise<unknown>, marquer: () => Promise<unknown>, compteur: keyof typeof bilan) => {
    try {
      await envoi();
      await marquer();
      bilan[compteur]++;
    } catch (e) {
      bilan.echecs++;
      console.error("Tâche quotidienne : envoi impossible", e);
    }
  };

  // 1. Retards : statut à jour, puis un seul avis par cotisation.
  await marquerRetards();
  const grace = await delaiGraceJours();
  const retards = await prisma.cotisation.findMany({
    where: { statut: "EN_RETARD", avisRetardEnvoyeLe: null, membre: { statut: "ACTIF" } },
    include: { membre: { select: { prenom: true, nom: true } } },
  });
  for (const c of retards) {
    await essayer(
      () => envoyerRappelCotisation(c.id, "retard"),
      () => prisma.cotisation.update({ where: { id: c.id }, data: { avisRetardEnvoyeLe: new Date() } }),
      "avisRetard",
    );
  }
  await envoyerResumeRetards(
    retards.map((c) => ({ nom: `${c.membre.prenom} ${c.membre.nom}`, annee: c.annee, montant: formaterMontant(c.montant) })),
  ).catch((e) => console.error("Résumé des retards : échec", e));

  // 2. Rappel quelques jours avant la fin du délai de grâce.
  const limiteRappel = new Date(maintenant - (grace - RAPPEL_AVANT_JOURS) * JOUR);
  const aRappeler = await prisma.cotisation.findMany({
    where: { statut: "EN_ATTENTE", rappelEnvoyeLe: null, echeance: { lte: limiteRappel }, membre: { statut: "ACTIF" } },
    select: { id: true },
  });
  for (const c of aRappeler) {
    await essayer(
      () => envoyerRappelCotisation(c.id, "rappel"),
      () => prisma.cotisation.update({ where: { id: c.id }, data: { rappelEnvoyeLe: new Date() } }),
      "rappelsCotisation",
    );
  }

  // 3. Rappel des événements qui commencent dans les 36 prochaines heures.
  // Billets confirmés (payés ou gratuits) : membres et grand public.
  const inscriptions = await prisma.inscriptionPubliqueEvenement.findMany({
    where: {
      statut: "PAYEE",
      rappelEnvoyeLe: null,
      evenement: { dateDebut: { gt: new Date(maintenant), lte: new Date(maintenant + 36 * 60 * 60 * 1000) } },
    },
    include: { evenement: true },
  });
  for (const i of inscriptions) {
    await essayer(
      () => envoyerRappelEvenement({ prenom: i.prenom, courriel: i.courriel }, i.evenement, urlBillet(i.evenementId, i.code)),
      () => prisma.inscriptionPubliqueEvenement.update({ where: { id: i.id }, data: { rappelEnvoyeLe: new Date() } }),
      "rappelsEvenement",
    );
  }

  return Response.json(bilan);
}
