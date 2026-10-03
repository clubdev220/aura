"use server";

import { after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifierLimite } from "@/lib/rate-limit";
import { adresseIpClient, delaiEnMinutes } from "@/lib/requete";
import { ageJetonFormulaire } from "@/lib/anti-robot";
import { courrielInterne, courrielMessageContact, envoyerCourriel, smtpConfigure } from "@/lib/email";
import { notifierAccuseContact } from "@/lib/notifications";

type Valeurs = { nom: string; courriel: string; sujet: string; message: string };
export type EtatContact = { erreur?: string; succes?: string; valeurs?: Valeurs } | undefined;

/** Délai minimal entre l'affichage du formulaire et son envoi. */
const DELAI_MINIMAL_MS = 3_000;
/** Au-delà, la page doit être rechargée. */
const AGE_MAXIMAL_MS = 24 * 60 * 60 * 1000;
const UNE_HEURE = 60 * 60 * 1000;

const MESSAGE_SUCCES = "Merci ! Votre message a bien été envoyé. Nous vous répondrons dans les meilleurs délais.";

const surUneLigne = (v: string) => v.replace(/\s+/g, " ").trim();

const schemaContact = z.object({
  nom: z.string().transform(surUneLigne).pipe(z.string().min(1, "Indiquez votre nom.").max(100, "Le nom est trop long.")),
  courriel: z
    .string()
    .trim()
    .max(254, "L’adresse courriel est trop longue.")
    .pipe(z.email("Saisissez une adresse courriel valide.")),
  sujet: z
    .string()
    .transform(surUneLigne)
    .pipe(z.string().min(1, "Indiquez le sujet de votre message.").max(150, "Le sujet est trop long.")),
  message: z
    .string()
    .trim()
    .min(10, "Votre message est trop court (10 caractères au minimum).")
    .max(5000, "Votre message est trop long (5 000 caractères au maximum)."),
});

export async function envoyerMessageContactAction(
  _etat: EtatContact,
  formData: FormData,
): Promise<EtatContact> {
  const valeurs: Valeurs = {
    nom: String(formData.get("nom") ?? ""),
    courriel: String(formData.get("courriel") ?? ""),
    sujet: String(formData.get("sujet") ?? ""),
    message: String(formData.get("message") ?? ""),
  };

  const ip = await adresseIpClient();
  const limite = verifierLimite(`contact:ip:${ip}`, 5, UNE_HEURE);
  if (!limite.autorise) {
    return {
      erreur: `Vous avez envoyé plusieurs messages récemment. Réessayez dans ${delaiEnMinutes(limite.reessayerDansMs)} minute(s) ou écrivez-nous directement par courriel.`,
      valeurs,
    };
  }

  // Champ piège invisible pour les humains : s'il est rempli, on fait comme si tout allait bien.
  if (String(formData.get("site_web") ?? "") !== "") {
    console.warn(`Formulaire de contact : envoi ignoré (champ piège rempli) depuis ${ip}.`);
    return { succes: MESSAGE_SUCCES };
  }

  const age = ageJetonFormulaire(String(formData.get("jeton_formulaire") ?? ""));
  if (age === null || age > AGE_MAXIMAL_MS) {
    return { erreur: "Le formulaire a expiré. Rechargez la page puis renvoyez votre message.", valeurs };
  }
  if (age < DELAI_MINIMAL_MS) {
    return { erreur: "Envoi trop rapide. Patientez quelques secondes puis réessayez.", valeurs };
  }

  const resultat = schemaContact.safeParse(valeurs);
  if (!resultat.success) {
    return { erreur: resultat.error.issues[0]?.message ?? "Données invalides.", valeurs };
  }
  const donnees = resultat.data;

  const enregistrement = await prisma.messageContact.create({
    data: { ...donnees, ip },
    select: { id: true },
  });

  // Envoi du courriel après la réponse ; le message est déjà conservé en base.
  after(async () => {
    const destinataire = courrielInterne();
    if (!destinataire && smtpConfigure()) {
      console.warn(`Formulaire de contact : CONTACT_TO non défini, message ${enregistrement.id} conservé en base seulement.`);
      return;
    }
    try {
      const { sujet, texte, html } = courrielMessageContact(donnees);
      const envoye = await envoyerCourriel({ a: destinataire ?? "(COURRIEL_INTERNE non défini)", type: "interne.contact", repondreA: donnees.courriel, sujet, texte, html });
      if (envoye) {
        await prisma.messageContact.update({ where: { id: enregistrement.id }, data: { courrielEnvoye: true } });
      }
    } catch (e) {
      console.error(`Formulaire de contact : échec de l'envoi du message ${enregistrement.id} :`, e);
    }
  });

  notifierAccuseContact(donnees.nom, donnees.courriel, donnees.sujet);
  return { succes: MESSAGE_SUCCES };
}
