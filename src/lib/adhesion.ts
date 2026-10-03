// Référentiel de l'adhésion, tiré de la Convention d'adhésion et d'engagement et de la
// Charte de confidentialité de L'AURA. Module sans dépendance serveur.

import type { CategorieCotisation, StatutDemande, StatutMembre } from "@/generated/prisma/client";

/** Versions des documents acceptés : enregistrées avec chaque demande comme preuve d'engagement. */
export const VERSION_CONVENTION = "Convention d'adhésion et d'engagement — 2026";
export const VERSION_CHARTE = "Charte de confidentialité CHARTE-INTERNE-2026";

export const DOCUMENTS_ADHESION = {
  convention: { titre: "Convention d'adhésion et d'engagement", url: "/adhesion/convention-adhesion-engagement-aura.pdf" },
  charte: { titre: "Charte de confidentialité et de protection des informations", url: "/adhesion/charte-confidentialite-aura.pdf" },
};

export const NUMERO_ENTREPRISE = "1825763-9";

export const CATEGORIES_COTISATION: Record<
  CategorieCotisation,
  { libelle: string; montantDefaut: number; montantTexte: string; precision: string | null; profil: string; avantages: string[]; organisationRequise: boolean }
> = {
  INDIVIDUEL: {
    libelle: "Étudiant ou Individuel",
    montantDefaut: 50,
    montantTexte: "50 $",
    precision: null,
    profil: "Étudiants, membres individuels et citoyens soutenant les initiatives de L'AURA.",
    avantages: [
      "Accès prioritaire et tarifs préférentiels aux sommets (SBCCA), galas et masterclasses.",
      "Répertoire communautaire, mentorat et participation aux groupes de travail.",
    ],
    organisationRequise: false,
  },
  ENTREPRENEUR: {
    libelle: "Entrepreneur ou Professionnel",
    montantDefaut: 150,
    montantTexte: "150 $",
    precision: null,
    profil: "Travailleurs autonomes et entrepreneurs désireux de développer leur réseau d'affaires.",
    avantages: [
      "Accompagnement stratégique import-export et missions commerciales B2B.",
      "Vitrine promotionnelle dédiée et mise en relation d'affaires ciblée.",
    ],
    organisationRequise: true,
  },
  PARTENAIRE: {
    libelle: "Partenaire ou Institution",
    montantDefaut: 50,
    montantTexte: "50 $",
    precision: "ou sur demande",
    profil: "Organismes et structures s'associant aux programmes de codéveloppement.",
    avantages: [
      "Visibilité institutionnelle accrue lors des événements majeurs.",
      "Codirection d'initiatives sectorielles et réseau haut niveau.",
    ],
    organisationRequise: true,
  },
};

export const ORDRE_CATEGORIES: CategorieCotisation[] = ["INDIVIDUEL", "ENTREPRENEUR", "PARTENAIRE"];

/** Les trois engagements de la charte d'adhésion (section 2 de la convention). */
export const ENGAGEMENTS = [
  {
    titre: "Neutralité et indépendance",
    texte: "Respect strict du caractère apolitique de l'organisation ; interdiction d'utiliser les tribunes de L'AURA à des fins de prosélytisme partisan.",
  },
  {
    titre: "Éthique et intégrité",
    texte: "Adhésion aux valeurs de transparence, de probité professionnelle et de respect mutuel dans tous les échanges intercommunautaires et B2B.",
  },
  {
    titre: "Esprit de codéveloppement",
    texte: "Volonté active de participer au partage de compétences, au mentorat et à la dynamisation des liens économiques et culturels bilatéraux.",
  },
];

export const LIBELLES_STATUT_MEMBRE: Record<StatutMembre, string> = {
  ACTIF: "Actif",
  SUSPENDU: "Suspendu",
  INACTIF: "Ancien membre",
};

export const COULEURS_STATUT_MEMBRE: Record<StatutMembre, "vert" | "or" | "gris"> = {
  ACTIF: "vert",
  SUSPENDU: "or",
  INACTIF: "gris",
};

export const LIBELLES_STATUT_DEMANDE: Record<StatutDemande, string> = {
  EN_ATTENTE: "En attente",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée",
};

/** Texte affiché après une demande tant que l'administration ne l'a pas personnalisé. */
export const INSTRUCTIONS_PAIEMENT_DEFAUT =
  "Une fois votre demande validée par le conseil, notre trésorerie vous contactera pour le paiement de votre cotisation annuelle.";

/** Durée de validité du lien d'invitation envoyé au nouveau membre. */
export const DUREE_INVITATION_JOURS = 7;
