// Libellés, utilitaires et types partagés par les pages de contenu (actualités, événements, documents, C.A.).

import type { PosteCA, Visibilite } from "@/generated/prisma/client";

/** État renvoyé par les server actions utilisées avec `useActionState`. */
export type EtatFormulaire = { erreur?: string; succes?: string } | undefined;

export const LIBELLES_VISIBILITE: Record<Visibilite, string> = {
  PUBLIC: "Public",
  MEMBRES: "Membres connectés",
  ADMIN: "Administrateurs seulement",
};

export const LIBELLES_POSTE: Record<PosteCA, string> = {
  PRESIDENT: "Président(e)",
  VICE_PRESIDENT: "Vice-président(e)",
  SECRETAIRE: "Secrétaire",
  TRESORIER: "Trésorier(ère)",
  ADMINISTRATEUR: "Administrateur(trice)",
};

/** Ordre d'affichage des postes au conseil. */
export const ORDRE_POSTES: PosteCA[] = ["PRESIDENT", "VICE_PRESIDENT", "SECRETAIRE", "TRESORIER", "ADMINISTRATEUR"];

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
