import type { ModeInscription, TarifInscription } from "@/generated/prisma/client";
import { analyserDate, versChampDate } from "@/lib/dates";

// Module sans dépendance serveur : utilisable dans les composants client.

export const LIBELLES_MODE_INSCRIPTION: Record<ModeInscription, string> = {
  AUCUNE: "Aucune inscription",
  MEMBRES: "Membres seulement",
  MEMBRES_ET_PUBLIC: "Membres et grand public",
  PUBLIC: "Grand public seulement",
};

export const DESCRIPTIONS_MODE_INSCRIPTION: Record<ModeInscription, string> = {
  AUCUNE: "Simple annonce : personne ne s'inscrit en ligne.",
  MEMBRES: "Seuls les membres connectés s'inscrivent, depuis leur espace (tarif membre, gratuit pour le conseil).",
  MEMBRES_ET_PUBLIC:
    "Les membres s'inscrivent avec leur compte (tarif membre, gratuit pour le conseil) ; le public, sans compte, au tarif public.",
  PUBLIC: "Formulaire ouvert à tous, au tarif public, y compris pour les membres.",
};

export const LIBELLES_TARIF: Record<TarifInscription, string> = {
  PUBLIC: "Grand public",
  MEMBRE: "Membre",
  CONSEIL: "Conseil (gratuit)",
};

/** Le grand public (sans compte) peut s'inscrire. */
export function ouvertAuPublic(mode: ModeInscription): boolean {
  return mode === "MEMBRES_ET_PUBLIC" || mode === "PUBLIC";
}

/** Les membres bénéficient de leur tarif (membre ou conseil) en s'inscrivant avec leur compte. */
export function ouvertAuxMembres(mode: ModeInscription): boolean {
  return mode === "MEMBRES" || mode === "MEMBRES_ET_PUBLIC";
}

export type FormuleSaisie = {
  /** Identifiant d'une formule existante (absent pour une nouvelle formule). */
  id?: string;
  libelle: string;
  prix: number;
  /** Prix membre ; null = même prix que le public. */
  prixMembre: number | null;
  placesParFormule: number;
  actif: boolean;
};

export type Formule = { prix: number | string | { toString(): string }; prixMembre: number | string | { toString(): string } | null };

/** Prix unitaire d'une formule selon le tarif de la personne inscrite. */
export function prixSelonTarif(formule: Formule, tarif: TarifInscription): number {
  if (tarif === "CONSEIL") return 0;
  if (tarif === "MEMBRE" && formule.prixMembre !== null) return Number(formule.prixMembre.toString());
  return Number(formule.prix.toString());
}

function lireMontant(valeur: unknown): number | null | "invalide" {
  if (valeur === null || valeur === undefined) return null;
  const brut = String(valeur).replace(/\s|\$/g, "").replace(",", ".");
  if (brut === "") return null;
  const n = Number(brut);
  if (!Number.isFinite(n) || n < 0 || n > 100000) return "invalide";
  return Math.round(n * 100) / 100;
}

/**
 * Analyse les formules envoyées par l'éditeur de l'administration (tableau JSON).
 * Vérifie libellés (uniques), prix, prix membre facultatif et nombre de personnes.
 */
export function analyserFormules(json: string): { formules: FormuleSaisie[]; erreur?: string } {
  let brutes: unknown;
  try {
    brutes = JSON.parse(json || "[]");
  } catch {
    return { formules: [], erreur: "Les formules envoyées sont illisibles. Rechargez la page puis réessayez." };
  }
  if (!Array.isArray(brutes) || brutes.length > 30) return { formules: [], erreur: "Trente formules au maximum." };

  const formules: FormuleSaisie[] = [];
  const libelles = new Set<string>();
  for (const [index, b] of brutes.entries()) {
    const f = (b ?? {}) as Record<string, unknown>;
    const libelle = String(f.libelle ?? "").replace(/\s+/g, " ").trim();
    if (!libelle) return { formules: [], erreur: `Formule ${index + 1} : indiquez un libellé.` };
    if (libelle.length > 120) return { formules: [], erreur: `Formule « ${libelle.slice(0, 30)}… » : libellé trop long (120 caractères max).` };
    const cle = libelle.toLocaleLowerCase("fr-CA");
    if (libelles.has(cle)) return { formules: [], erreur: `La formule « ${libelle} » est présente deux fois.` };

    const prix = lireMontant(f.prix);
    if (prix === null || prix === "invalide") {
      return { formules: [], erreur: `Formule « ${libelle} » : indiquez un prix public valide (ex. 60 ou 60,00 ; 0 = gratuit).` };
    }
    const prixMembre = lireMontant(f.prixMembre);
    if (prixMembre === "invalide") return { formules: [], erreur: `Formule « ${libelle} » : le prix membre est invalide.` };

    const places = Number(f.placesParFormule ?? 1);
    if (!Number.isInteger(places) || places < 1 || places > 50) {
      return { formules: [], erreur: `Formule « ${libelle} » : le nombre de personnes doit être un entier entre 1 et 50.` };
    }
    const id = typeof f.id === "string" && f.id.length > 0 && f.id.length <= 50 ? f.id : undefined;

    libelles.add(cle);
    formules.push({ id, libelle, prix, prixMembre, placesParFormule: places, actif: f.actif !== false });
  }
  return { formules };
}

/**
 * Un événement sans date de fin reste d'actualité toute la journée québécoise de son début.
 * Évite qu'une activité du jour bascule « passé » dès son heure de début.
 */
export function estTermine(
  evenement: { dateDebut: Date; dateFin: Date | null },
  maintenant: Date = new Date(),
): boolean {
  if (evenement.dateFin) return evenement.dateFin < maintenant;
  const debutJournee = analyserDate(versChampDate(maintenant));
  return debutJournee !== null && evenement.dateDebut < debutJournee;
}

/** Prix lisible : « Gratuit » pour 0, sinon « 60,00 $ ». */
export function formaterPrix(montant: number | string | { toString(): string }): string {
  const n = Number(montant.toString());
  if (n === 0) return "Gratuit";
  return formaterMontant(n);
}

/** Montant formaté à la québécoise, sans le mot « Gratuit » (pour les totaux) : « 1 234,50 $ ». */
export function formaterMontant(montant: number | string | { toString(): string }): string {
  const n = Number(montant.toString());
  const [entier, decimales] = n.toFixed(2).split(".");
  return `${entier.replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${decimales} $`;
}
