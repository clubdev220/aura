"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ageJetonFormulaire } from "@/lib/anti-robot";
import { codeBilletUnique, urlBillet } from "@/lib/billets";
import { estTermine, formaterPrix } from "@/lib/evenements";
import { notifierBilletPret, notifierInscriptionPubliqueEvenement } from "@/lib/notifications";
import { lireParametre } from "@/lib/parametres";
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
const MESSAGE_SUCCES = "Merci ! Votre inscription est enregistrée. Votre billet est en attente de paiement.";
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

  const evenementId = String(formData.get("evenementId") ?? "");
  const maintenant = new Date();
  const evenement = await prisma.evenement.findFirst({
    where: { id: evenementId, visibilite: "PUBLIC", inscriptionPublique: true },
    include: { formules: { where: { actif: true }, orderBy: { ordre: "asc" } } },
  });
  if (!evenement) return { erreur: "Cet événement n’est pas ouvert aux inscriptions.", valeurs };

  if (estTermine(evenement, maintenant)) return { erreur: "Cet événement est terminé.", valeurs };
  if (evenement.dateLimiteInscription && evenement.dateLimiteInscription < maintenant) {
    return { erreur: "La date limite d’inscription est dépassée.", valeurs };
  }

  const lignes: {
    formuleId: string;
    libelle: string;
    quantite: number;
    personnes: number;
    prixUnitaire: number;
  }[] = [];

  for (const formule of evenement.formules) {
    const quantite = Number(formData.get(`quantite_${formule.id}`) ?? "0");
    if (!Number.isInteger(quantite) || quantite < 0 || quantite > 20) {
      return { erreur: "Une quantité saisie est invalide.", valeurs };
    }
    if (quantite === 0) continue;
    lignes.push({
      formuleId: formule.id,
      libelle: formule.libelle,
      quantite,
      personnes: quantite * formule.placesParFormule,
      prixUnitaire: Number(formule.prix),
    });
  }

  if (lignes.length === 0) {
    return { erreur: "Choisissez au moins une place pour vous inscrire.", valeurs };
  }

  const personnesDemandees = lignes.reduce((n, l) => n + l.personnes, 0);
  if (evenement.capacite) {
    const dejaInscrits = await prisma.ligneInscriptionPublique.aggregate({
      where: { inscription: { evenementId: evenement.id } },
      _sum: { personnes: true },
    });
    const restantes = evenement.capacite - (dejaInscrits._sum.personnes ?? 0);
    if (personnesDemandees > restantes) {
      return {
        erreur:
          restantes <= 0
            ? "L’événement est complet."
            : `Il ne reste que ${restantes} place(s) disponible(s) pour cet événement.`,
        valeurs,
      };
    }
  }

  const dejaInscrit = await prisma.inscriptionPubliqueEvenement.findUnique({
    where: { evenementId_courriel: { evenementId: evenement.id, courriel: donnees.courriel } },
    select: { id: true },
  });
  if (dejaInscrit) {
    return {
      erreur:
        "Une inscription existe déjà avec ce courriel. Écrivez-nous à contact@laura-ca.com pour la modifier ou l’annuler.",
      valeurs,
    };
  }

  const total = lignes.reduce((n, l) => n + l.prixUnitaire * l.quantite, 0);
  const code = await codeBilletUnique();
  const paye = total === 0;
  const instructions = await lireParametre("instructionsPaiementEvenement");
  const lienBillet = urlBillet(evenement.id, code);

  await prisma.inscriptionPubliqueEvenement.create({
    data: {
      evenementId: evenement.id,
      prenom: donnees.prenom,
      nom: donnees.nom,
      courriel: donnees.courriel,
      telephone: donnees.telephone || null,
      message: donnees.message || null,
      consentementDonnees: true,
      ip,
      code,
      montantTotal: total,
      statut: paye ? "PAYEE" : "EN_ATTENTE",
      payeeLe: paye ? new Date() : null,
      lignes: {
        create: lignes.map((l) => ({
          formuleId: l.formuleId,
          quantite: l.quantite,
          personnes: l.personnes,
          prixUnitaire: l.prixUnitaire,
        })),
      },
    },
  });

  const evenementCourriel = {
    id: evenement.id,
    titre: evenement.titre,
    dateDebut: evenement.dateDebut,
    dateFin: evenement.dateFin,
    lieu: evenement.lieu,
  };

  if (paye) {
    notifierBilletPret({
      prenom: donnees.prenom,
      courriel: donnees.courriel,
      evenement: evenementCourriel,
      code,
      urlBillet: lienBillet,
    });
  } else {
    notifierInscriptionPubliqueEvenement({
      prenom: donnees.prenom,
      nom: donnees.nom,
      courriel: donnees.courriel,
      telephone: donnees.telephone || null,
      message: donnees.message || null,
      evenement: evenementCourriel,
      lignes: lignes.map((l) => ({
        libelle: l.libelle,
        quantite: l.quantite,
        personnes: l.personnes,
        prixUnitaire: l.prixUnitaire,
      })),
      total,
      code,
      instructions,
      urlBillet: lienBillet,
    });
  }

  revalidatePath("/evenements");
  revalidatePath(`/evenements/${evenement.id}`);
  revalidatePath("/membres/administration/evenements");
  revalidatePath(`/membres/administration/evenements/${evenement.id}`);

  return {
    succes: {
      message: paye ? MESSAGE_SUCCES_GRATUIT : MESSAGE_SUCCES,
      recapitulatif: lignes.map(
        (l) => `${l.quantite} × ${l.libelle} (${l.personnes} pers.) — ${formaterPrix(l.prixUnitaire * l.quantite)}`,
      ),
      total,
      code,
      urlBillet: lienBillet,
      instructions: paye ? "" : instructions,
      paye,
    },
  };
}
