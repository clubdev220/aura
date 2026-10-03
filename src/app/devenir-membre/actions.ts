"use server";

import { after } from "next/server";
import { z } from "zod";
import { CATEGORIES_COTISATION, VERSION_CHARTE, VERSION_CONVENTION } from "@/lib/adhesion";
import { ageJetonFormulaire } from "@/lib/anti-robot";
import { courrielAccuseAdhesion, courrielInterne, courrielNouvelleDemande, envoyerCourriel } from "@/lib/email";
import { lireParametre } from "@/lib/parametres";
import { prisma } from "@/lib/prisma";
import { verifierLimite } from "@/lib/rate-limit";
import { adresseIpClient, delaiEnMinutes } from "@/lib/requete";

const CHAMPS = ["prenom", "nom", "courriel", "telephone", "ville", "pays", "categorie", "organisation", "motivation", "signature"] as const;
type Valeurs = Record<(typeof CHAMPS)[number], string>;
export type EtatAdhesion = { erreur?: string; succes?: { instructions: string }; valeurs?: Valeurs } | undefined;

const DELAI_MINIMAL_MS = 5_000;
const AGE_MAXIMAL_MS = 24 * 60 * 60 * 1000;
const UNE_HEURE = 60 * 60 * 1000;

const surUneLigne = (v: string) => v.replace(/\s+/g, " ").trim();
const texteCourt = (requis: string, max: number) =>
  z.string().transform(surUneLigne).pipe(z.string().min(1, requis).max(max, `Ce champ est trop long (${max} caractères au maximum).`));

const schemaAdhesion = z
  .object({
    prenom: texteCourt("Indiquez votre prénom.", 100),
    nom: texteCourt("Indiquez votre nom.", 100),
    courriel: z.string().trim().toLowerCase().max(254, "L’adresse courriel est trop longue.").pipe(z.email("Saisissez une adresse courriel valide.")),
    telephone: z
      .string()
      .trim()
      .max(30, "Le numéro de téléphone est trop long.")
      .refine((v) => v === "" || /^[0-9+().\s-]{7,30}$/.test(v), "Le numéro de téléphone est invalide."),
    ville: texteCourt("Indiquez votre ville.", 100),
    pays: texteCourt("Indiquez votre pays.", 100),
    categorie: z.enum(["INDIVIDUEL", "ENTREPRENEUR", "PARTENAIRE"], { error: "Choisissez une catégorie de cotisation." }),
    organisation: z.string().transform(surUneLigne).pipe(z.string().max(150, "Le nom de l’organisation est trop long.")),
    motivation: z
      .string()
      .trim()
      .min(20, "Présentez votre motivation en quelques phrases (20 caractères au minimum).")
      .max(3000, "Votre motivation est trop longue (3 000 caractères au maximum)."),
    signature: texteCourt("Saisissez votre nom complet pour signer.", 200),
  })
  .refine((d) => !CATEGORIES_COTISATION[d.categorie].organisationRequise || d.organisation.length > 0, {
    message: "Indiquez votre entreprise, profession ou organisation.",
  });

/** Compare deux noms sans tenir compte des accents, de la casse ni de l'ordre prénom/nom. */
function normaliser(v: string) {
  return v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim()
    .split(" ")
    .sort()
    .join(" ");
}

export async function demanderAdhesionAction(_etat: EtatAdhesion, formData: FormData): Promise<EtatAdhesion> {
  const valeurs = Object.fromEntries(CHAMPS.map((c) => [c, String(formData.get(c) ?? "")])) as Valeurs;

  const ip = await adresseIpClient();
  const limite = verifierLimite(`adhesion:ip:${ip}`, 3, UNE_HEURE);
  if (!limite.autorise) {
    return { erreur: `Plusieurs demandes ont été envoyées récemment. Réessayez dans ${delaiEnMinutes(limite.reessayerDansMs)} minute(s).`, valeurs };
  }

  const instructions = await lireParametre("instructionsPaiement");

  // Champ piège invisible pour les humains : s'il est rempli, on fait comme si tout allait bien.
  if (String(formData.get("site_web") ?? "") !== "") {
    console.warn(`Demande d'adhésion ignorée (champ piège rempli) depuis ${ip}.`);
    return { succes: { instructions } };
  }

  const age = ageJetonFormulaire(String(formData.get("jeton_formulaire") ?? ""));
  if (age === null || age > AGE_MAXIMAL_MS) return { erreur: "Le formulaire a expiré. Rechargez la page puis renvoyez votre demande.", valeurs };
  if (age < DELAI_MINIMAL_MS) return { erreur: "Envoi trop rapide. Patientez quelques secondes puis réessayez.", valeurs };

  if (formData.get("accepte_convention") !== "oui") return { erreur: "Vous devez accepter la Convention d’adhésion et d’engagement.", valeurs };
  if (formData.get("accepte_charte") !== "oui") return { erreur: "Vous devez accepter la Charte de confidentialité.", valeurs };
  if (formData.get("consentement") !== "oui") {
    return { erreur: "Vous devez consentir au traitement de vos renseignements personnels pour l’étude de votre demande.", valeurs };
  }

  const resultat = schemaAdhesion.safeParse(valeurs);
  if (!resultat.success) return { erreur: resultat.error.issues[0]?.message ?? "Données invalides.", valeurs };
  const d = resultat.data;

  if (normaliser(d.signature) !== normaliser(`${d.prenom} ${d.nom}`)) {
    return { erreur: "La signature doit reprendre exactement votre prénom et votre nom.", valeurs };
  }

  const enCours = await prisma.demandeAdhesion.findFirst({
    where: { courriel: { equals: d.courriel, mode: "insensitive" }, statut: "EN_ATTENTE" },
    select: { id: true },
  });
  if (enCours) {
    return { erreur: "Une demande est déjà en cours d’étude pour cette adresse courriel. Nous vous répondrons prochainement.", valeurs };
  }

  // Un compte existe déjà : la demande est enregistrée et signalée à l'administration, sans le révéler
  // au visiteur (la liste des membres est confidentielle).
  const compteExistant = !!(await prisma.user.findFirst({
    where: { email: { equals: d.courriel, mode: "insensitive" } },
    select: { id: true },
  }));

  const demande = await prisma.demandeAdhesion.create({
    data: {
      prenom: d.prenom,
      nom: d.nom,
      courriel: d.courriel,
      telephone: d.telephone || null,
      ville: d.ville,
      pays: d.pays,
      categorieCotisation: d.categorie,
      organisation: d.organisation || null,
      motivation: d.motivation,
      signatureNom: d.signature,
      versionConvention: VERSION_CONVENTION,
      versionCharte: VERSION_CHARTE,
      consentementDonnees: true,
      ip,
      compteExistant,
    },
    select: { id: true },
  });

  after(async () => {
    try {
      const accuse = courrielAccuseAdhesion(d.prenom, CATEGORIES_COTISATION[d.categorie].libelle, instructions);
      await envoyerCourriel({ a: d.courriel, type: "adhesion.accuse", ...accuse, repondreA: courrielInterne() ?? undefined });
      const destinataire = courrielInterne();
      const notification = courrielNouvelleDemande({
        nom: `${d.prenom} ${d.nom}`,
        categorie: CATEGORIES_COTISATION[d.categorie].libelle,
        url: `${process.env.AUTH_URL ? new URL(process.env.AUTH_URL).origin : ""}/membres/administration/adhesions/${demande.id}`,
      });
      await envoyerCourriel({ a: destinataire ?? "(COURRIEL_INTERNE non défini)", type: "interne.adhesion", repondreA: d.courriel, ...notification });
    } catch (e) {
      console.error(`Demande d'adhésion ${demande.id} : échec de l'envoi des courriels`, e);
    }
  });

  return { succes: { instructions } };
}
