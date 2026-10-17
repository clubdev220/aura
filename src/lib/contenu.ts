// Libellés, utilitaires et types partagés par les pages de contenu (actualités, événements, documents, C.A.).

import type { PosteCA, Visibilite } from "@/generated/prisma/client";

/** État renvoyé par les server actions utilisées avec `useActionState`. */
export type EtatFormulaire = { erreur?: string; succes?: string } | undefined;

export const LIBELLES_VISIBILITE: Record<Visibilite, string> = {
  PUBLIC: "Public",
  MEMBRES: "Membres connectés",
  ADMIN: "Équipe d'administration",
};

export const LIBELLES_POSTE: Record<PosteCA, string> = {
  PRESIDENT: "Président(e) du conseil d'administration (PCA)",
  PRESIDENT_COORDINATEUR: "Président(e) / Coordinateur(trice) général(e)",
  VICE_PRESIDENT: "Vice-président(e)",
  SECRETAIRE: "Secrétaire général(e)",
  TRESORIER: "Trésorier(ère) général(e)",
  CHARGE_AFFAIRES_ADMINISTRATIVES: "Chargé(e) aux affaires administratives et à l'organisation",
  DIRECTEUR_PARTENARIATS: "Directeur(trice) des partenariats et du développement économique",
  DIRECTEUR_COMMUNICATIONS: "Directeur(trice) des communications et des affaires culturelles",
  CONSEILLER_NUMERIQUE: "Conseiller(ère) aux affaires stratégiques et au rayonnement numérique",
  DIRECTEUR_AFFAIRES_VISUELLES: "Directeur(trice) des affaires visuelles et du patrimoine iconographique",
  DIRECTEUR_AUDIOVISUEL: "Directeur(trice) des projets audiovisuels et de la diplomatie culturelle",
  DIRECTEUR_SCIENTIFIQUE: "Directeur(trice) scientifique et du contenu thématique",
  DIRECTEUR_INGENIERIE_FINANCIERE: "Directeur(trice) de l'ingénierie financière et des levées de fonds",
  PLANIFICATION_LOGISTIQUE_INTERNE: "Planification de la logistique interne",
  ADMINISTRATEUR: "Administrateur(trice)",
};

/** Missions de chaque poste (plan d'action stratégique par dirigeant 2026-2030). */
export const DESCRIPTIONS_POSTE: Record<PosteCA, string> = {
  PRESIDENT: "Gouvernance et haute surveillance, diplomatie institutionnelle et validation des orientations stratégiques.",
  PRESIDENT_COORDINATEUR: "Pilotage opérationnel global, exécution de la vision et représentation exécutive de l'organisation.",
  VICE_PRESIDENT: "Soutien à la coordination, supervision transversale des projets et représentation régionale.",
  SECRETAIRE: "Administration, procès-verbaux, registre des membres, communication interne et conformité légale.",
  TRESORIER: "Gestion financière et budgétaire, transparence, levée de fonds et rapports financiers.",
  CHARGE_AFFAIRES_ADMINISTRATIVES: "Logistique des événements, gestion des ressources et appui opérationnel aux délégations.",
  DIRECTEUR_PARTENARIATS: "Carrefour d'import-export, missions et foires B2B, alliances avec les acteurs économiques.",
  DIRECTEUR_COMMUNICATIONS: "Stratégie médiatique, diplomatie culturelle et rayonnement communautaire.",
  CONSEILLER_NUMERIQUE: "Transformation numérique, veille stratégique et influence en ligne.",
  DIRECTEUR_AFFAIRES_VISUELLES: "Identité visuelle et artistique, valorisation et archives iconographiques.",
  DIRECTEUR_AUDIOVISUEL: "Production audiovisuelle, diplomatie par l'image et partenariats médias.",
  DIRECTEUR_SCIENTIFIQUE: "Orientation scientifique et éditoriale, conception des contenus des forums et colloques, liens avec le milieu universitaire et les chercheurs.",
  DIRECTEUR_INGENIERIE_FINANCIERE: "Montage financier des projets, recherche de subventions et de partenaires financiers, stratégie de levées de fonds et suivi des financements.",
  PLANIFICATION_LOGISTIQUE_INTERNE: "Gestion de la vie associative courante et soutien administratif opérationnel aux comités.",
  ADMINISTRATEUR: "Membre du conseil d'administration.",
};

/** Ordre d'affichage des postes au conseil. */
export const ORDRE_POSTES: PosteCA[] = [
  "PRESIDENT",
  "PRESIDENT_COORDINATEUR",
  "VICE_PRESIDENT",
  "SECRETAIRE",
  "TRESORIER",
  "CHARGE_AFFAIRES_ADMINISTRATIVES",
  "DIRECTEUR_PARTENARIATS",
  "DIRECTEUR_COMMUNICATIONS",
  "CONSEILLER_NUMERIQUE",
  "DIRECTEUR_AFFAIRES_VISUELLES",
  "DIRECTEUR_AUDIOVISUEL",
  "DIRECTEUR_SCIENTIFIQUE",
  "PLANIFICATION_LOGISTIQUE_INTERNE",
  "DIRECTEUR_INGENIERIE_FINANCIERE",
  "ADMINISTRATEUR",
];

/** Le plan d'action couvre 2026-2030 : l'année 1 correspond à 2026. */
export const PLAN_PREMIERE_ANNEE = 2026;
export const PLAN_NB_ANNEES = 5;

export function libelleAnneePlan(anneePlan: number): string {
  return `Plan d'action — année ${anneePlan} (${PLAN_PREMIERE_ANNEE + anneePlan - 1})`;
}

/** Messages de confirmation affichés après une redirection (`?message=<code>`). */
export const MESSAGES_FLASH: Record<string, string> = {
  "article-cree": "L'actualité a été créée.",
  "article-modifie": "L'actualité a été mise à jour.",
  "article-supprime": "L'actualité a été supprimée.",
  "evenement-cree": "L'événement a été créé.",
  "evenement-modifie": "L'événement a été mis à jour.",
  "evenement-supprime": "L'événement a été supprimé.",
  "document-televerse": "Le document a été téléversé.",
  "document-modifie": "Le document a été mis à jour.",
  "document-supprime": "Le document a été supprimé.",
  "poste-attribue": "Le poste a été attribué.",
  "poste-modifie": "Le mandat a été mis à jour.",
  "poste-termine": "Le mandat a été terminé.",
  "poste-supprime": "Le poste a été retiré.",
  "membre-modifie": "Le membre a été mis à jour.",
  "membre-supprime": "Le membre a été supprimé.",
};

/** Transforme un titre en adresse lisible : « Événement d'été 2026 » → « evenement-d-ete-2026 ». */
export function slugifier(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Découpe un texte brut en paragraphes (séparés par une ligne vide). */
export function paragraphes(texte: string): string[] {
  return texte
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function formaterTaille(octets: number | null | undefined): string {
  if (!octets) return "—";
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}
