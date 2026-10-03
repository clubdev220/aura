"use server";

import { after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifierLimite } from "@/lib/rate-limit";
import { adresseIpClient, delaiEnMinutes } from "@/lib/requete";
import { genererJeton, hacherJeton } from "@/lib/mot-de-passe";
import { courrielReinitialisation, envoyerCourriel } from "@/lib/email";

export type EtatDemande = { erreur?: string; succes?: string; courriel?: string } | undefined;

const DUREE_VALIDITE_MINUTES = 60;
const QUINZE_MINUTES = 15 * 60 * 1000;
const UNE_HEURE = 60 * 60 * 1000;

// Message identique que le compte existe ou non (pas d'énumération des comptes).
const MESSAGE_GENERIQUE =
  "Si un compte est associé à cette adresse, un courriel contenant un lien de réinitialisation vient d’être envoyé. Pensez à vérifier vos courriels indésirables. Le lien est valable une heure.";

const schemaCourriel = z.string().trim().toLowerCase().pipe(z.email("Saisissez une adresse courriel valide."));

function urlDuSite() {
  const base = process.env.AUTH_URL;
  if (!base) throw new Error("AUTH_URL n'est pas défini : impossible de construire le lien de réinitialisation.");
  return new URL(base).origin;
}

export async function demanderReinitialisationAction(
  _etat: EtatDemande,
  formData: FormData,
): Promise<EtatDemande> {
  const site = urlDuSite();
  const ip = await adresseIpClient();
  const limiteIp = verifierLimite(`mdp-oublie:ip:${ip}`, 5, QUINZE_MINUTES);
  if (!limiteIp.autorise) {
    return {
      erreur: `Trop de demandes depuis votre connexion. Réessayez dans ${delaiEnMinutes(limiteIp.reessayerDansMs)} minute(s).`,
    };
  }

  const saisie = String(formData.get("email") ?? "");
  const resultat = schemaCourriel.safeParse(saisie);
  if (!resultat.success) {
    return { erreur: "Saisissez une adresse courriel valide.", courriel: saisie };
  }
  const courriel = resultat.data;

  // Limite par adresse : au-delà, on répond la même chose sans renvoyer de courriel.
  const limiteCourriel = verifierLimite(`mdp-oublie:email:${courriel}`, 3, UNE_HEURE);
  if (!limiteCourriel.autorise) return { succes: MESSAGE_GENERIQUE };

  const user = await prisma.user.findFirst({
    where: { email: { equals: courriel, mode: "insensitive" } },
    select: { id: true, email: true },
  });

  if (user) {
    const jeton = genererJeton();
    await prisma.$transaction([
      // Un seul lien valide à la fois : les demandes précédentes non utilisées sont annulées.
      prisma.jetonReinitialisation.deleteMany({ where: { userId: user.id, utiliseLe: null } }),
      prisma.jetonReinitialisation.create({
        data: {
          userId: user.id,
          hashJeton: hacherJeton(jeton),
          expireLe: new Date(Date.now() + DUREE_VALIDITE_MINUTES * 60 * 1000),
        },
      }),
    ]);

    const url = `${site}/connexion/reinitialiser?jeton=${encodeURIComponent(jeton)}`;
    const { sujet, texte, html } = courrielReinitialisation(url, DUREE_VALIDITE_MINUTES);
    // Envoi après la réponse : le temps de réponse ne révèle pas si le compte existe.
    after(() =>
      envoyerCourriel({ a: user.email, type: "compte.reinitialisation", sujet, texte, html }).catch((e) =>
        console.error("Échec de l'envoi du courriel de réinitialisation :", e),
      ),
    );
  }

  return { succes: MESSAGE_GENERIQUE };
}
