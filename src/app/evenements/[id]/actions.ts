"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ageJetonFormulaire } from "@/lib/anti-robot";
import { sessionMembre, visibilitesAutorisees } from "@/lib/autorisation";
import { estTermine, formaterPrix, ouvertAuPublic, ouvertAuxMembres } from "@/lib/evenements";
import { enregistrerInscription, membreDeSession } from "@/lib/inscriptions";
import { prisma } from "@/lib/prisma";
import { verifierLimite } from "@/lib/rate-limit";
import { adresseIpClient, delaiEnMinutes } from "@/lib/requete";

type Valeurs = {
  prenom: string;
  nom: string;
  courriel: string;
  telephone: string;
  message: string;
};

export type EtatInscriptionPublique =
  | {
      erreur?: string;
      succes?: {
        message: string;
        recapitulatif: string[];
        total: number;
        code: string;
        urlBillet: string;
        instructions: string;
        paye: boolean;
      };
      valeurs?: Valeurs;
    }
  | undefined;

const DELAI_MINIMAL_MS = 3_000;
const AGE_MAXIMAL_MS = 24 * 60 * 60 * 1000;
const UNE_HEURE = 60 * 60 * 1000;
const MESSAGE_SUCCES =
  "Merci ! Votre inscription est enregistrée. Un membre de l’équipe de L’AURA vous contactera pour la suite (paiement et billet).";
const MESSAGE_SUCCES_GRATUIT = "Merci ! Votre inscription est confirmée et votre billet est prêt.";

const surUneLigne = (v: string) => v.replace(/\s+/g, " ").trim();

const schemaInscription = z.object({
  prenom: z
    .string()
    .transform(surUneLigne)
    .pipe(z.string().min(1, "Indiquez votre prénom.").max(100, "Le prénom est trop long.")),
  nom: z
    .string()
    .transform(surUneLigne)
    .pipe(z.string().min(1, "Indiquez votre nom.").max(100, "Le nom est trop long.")),
  courriel: z
    .string()
    .trim()
    .max(254, "L’adresse courriel est trop longue.")
    .pipe(z.email("Saisissez une adresse courriel valide.")),
  telephone: z
    .string()
    .transform(surUneLigne)
    .pipe(z.string().max(30, "Le numéro de téléphone est trop long.")),
  message: z.string().trim().max(1000, "Le message est trop long (1 000 caractères au maximum)."),
  consentement: z.literal("oui", { error: "Vous devez accepter la conservation de vos renseignements." }),
});

const schemaComplementMembre = z.object({
  telephone: z
    .string()
    .transform(surUneLigne)
    .pipe(z.string().max(30, "Le numéro de téléphone est trop long.")),
  message: z.string().trim().max(1000, "Le message est trop long (1 000 caractères au maximum)."),
});

export async function inscrireEvenementAction(
  _etat: EtatInscriptionPublique,
  formData: FormData,
): Promise<EtatInscriptionPublique> {
  const valeurs: Valeurs = {
    prenom: String(formData.get("prenom") ?? ""),
    nom: String(formData.get("nom") ?? ""),
    courriel: String(formData.get("courriel") ?? ""),
    telephone: String(formData.get("telephone") ?? ""),
    message: String(formData.get("message") ?? ""),
  };

  const ip = await adresseIpClient();
  const limite = verifierLimite(`evenement:inscription:ip:${ip}`, 5, UNE_HEURE);
  if (!limite.autorise) {
    return {
      erreur: `Trop de tentatives d’inscription. Réessayez dans ${delaiEnMinutes(limite.reessayerDansMs)} minute(s).`,
      valeurs,
    };
  }

  // Champ piège invisible pour les humains : s'il est rempli, on simule un succès.
  if (String(formData.get("site_web") ?? "") !== "") {
    console.warn(`Inscription à un événement : envoi ignoré (champ piège rempli) depuis ${ip}.`);
    return {
      succes: {
        message: MESSAGE_SUCCES_GRATUIT,
        recapitulatif: [],
        total: 0,
        code: "XXXX-XXXX",
        urlBillet: "/evenements",
        instructions: "",
        paye: true,
      },
    };
  }

  const age = ageJetonFormulaire(String(formData.get("jeton_formulaire") ?? ""));
  if (age === null || age > AGE_MAXIMAL_MS) {
    return { erreur: "Le formulaire a expiré. Rechargez la page puis réessayez.", valeurs };
  }
  if (age < DELAI_MINIMAL_MS) {
    return { erreur: "Envoi trop rapide. Patientez quelques secondes puis réessayez.", valeurs };
  }

  const evenementId = String(formData.get("evenementId") ?? "");
  const session = await sessionMembre();
  const maintenant = new Date();
  const evenement = await prisma.evenement.findFirst({
    where: { id: evenementId, visibilite: { in: visibilitesAutorisees(session) }, modeInscription: { not: "AUCUNE" } },
    include: { formules: { where: { actif: true }, orderBy: { ordre: "asc" } } },
  });
  if (!evenement || evenement.formules.length === 0) {
    return { erreur: "Cet événement n’est pas ouvert aux inscriptions.", valeurs };
  }
  if (estTermine(evenement, maintenant)) return { erreur: "Cet événement est terminé.", valeurs };
  if (evenement.dateLimiteInscription && evenement.dateLimiteInscription < maintenant) {
    return { erreur: "La date limite d’inscription est dépassée.", valeurs };
  }

  // Un membre connecté s'inscrit avec son compte : coordonnées du compte et tarif membre (ou conseil).
  const membre = await membreDeSession(session);
  const avecCompte = membre !== null && ouvertAuxMembres(evenement.modeInscription);
  if (!avecCompte && !ouvertAuPublic(evenement.modeInscription)) {
    return { erreur: "Cet événement est réservé aux membres : connectez-vous à votre espace membre pour vous inscrire.", valeurs };
  }

  let identite: { prenom: string; nom: string; courriel: string; telephone: string | null; message: string | null };
  if (avecCompte) {
    const complement = schemaComplementMembre.safeParse({ telephone: valeurs.telephone, message: valeurs.message });
    if (!complement.success) return { erreur: complement.error.issues[0]?.message ?? "Données invalides.", valeurs };
    identite = {
      prenom: membre.prenom,
      nom: membre.nom,
      courriel: membre.courriel,
      telephone: complement.data.telephone || membre.telephone,
      message: complement.data.message || null,
    };
  } else {
    const resultat = schemaInscription.safeParse({
      prenom: valeurs.prenom,
      nom: valeurs.nom,
      courriel: valeurs.courriel,
      telephone: valeurs.telephone,
      message: valeurs.message,
      consentement: formData.get("consentement"),
    });
    if (!resultat.success) {
      return { erreur: resultat.error.issues[0]?.message ?? "Données invalides.", valeurs };
    }
    const donnees = resultat.data;
    identite = {
      prenom: donnees.prenom,
      nom: donnees.nom,
      courriel: donnees.courriel,
      telephone: donnees.telephone || null,
      message: donnees.message || null,
    };
  }

  const quantites: Record<string, number> = {};
  for (const formule of evenement.formules) {
    quantites[formule.id] = Number(formData.get(`quantite_${formule.id}`) ?? "0");
  }

  const tarif = avecCompte ? membre.tarif : "PUBLIC";
  const resultat = await enregistrerInscription({
    evenement,
    identite,
    tarif,
    membreId: membre?.id ?? null,
    quantites,
    ip,
  });
  if ("erreur" in resultat) {
    return { erreur: resultat.erreur === "Choisissez au moins une place." ? "Choisissez au moins une place pour vous inscrire." : resultat.erreur, valeurs };
  }

  revalidatePath("/evenements");
  revalidatePath(`/evenements/${evenement.id}`);
  revalidatePath("/membres/evenements");
  revalidatePath("/membres/administration/inscriptions");
  revalidatePath(`/membres/administration/inscriptions/${evenement.id}`);

  return {
    succes: {
      message: resultat.paye ? MESSAGE_SUCCES_GRATUIT : MESSAGE_SUCCES,
      recapitulatif: resultat.lignes.map(
        (l) => `${l.quantite} × ${l.libelle} (${l.personnes} pers.) — ${formaterPrix(l.prixUnitaire * l.quantite)}`,
      ),
      total: resultat.total,
      code: resultat.code,
      urlBillet: resultat.urlBillet,
      instructions: resultat.instructions,
      paye: resultat.paye,
    },
  };
}
