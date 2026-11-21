import { analyserDate, versChampDate } from "@/lib/dates";

export type FormuleSaisie = {
  libelle: string;
  prix: number;
  placesParFormule: number;
};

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

/**
 * Analyse le contenu du champ « Formules et tarifs » de l'administration.
 * Une formule par ligne, au format « Libellé | Prix | Places » (les places sont facultatives).
 */
export function analyserFormules(texte: string): { formules: FormuleSaisie[]; erreur?: string } {
  const formules: FormuleSaisie[] = [];
  const libelles = new Set<string>();

  for (const [index, brute] of texte.split(/\r?\n/).entries()) {
    const ligne = brute.trim();
    if (!ligne) continue;

    const parties = ligne.split("|").map((p) => p.trim());
    const libelle = parties[0] ?? "";
    if (!libelle) return { formules: [], erreur: `Formule ${index + 1} : indiquez un libellé.` };
    if (libelles.has(libelle.toLocaleLowerCase("fr-CA"))) {
      return { formules: [], erreur: `La formule « ${libelle} » est présente deux fois.` };
    }

    const prixBrut = (parties[1] ?? "").replace(/\s|\$/g, "").replace(",", ".");
    const prix = Number(prixBrut);
    if (prixBrut === "" || !Number.isFinite(prix) || prix < 0) {
      return { formules: [], erreur: `Formule « ${libelle} » : indiquez un prix valide (ex. 60 ou 60,00).` };
    }

    const placesBrutes = (parties[2] ?? "").trim();
    const placesParFormule = placesBrutes === "" ? 1 : Number(placesBrutes);
    if (!Number.isInteger(placesParFormule) || placesParFormule < 1 || placesParFormule > 50) {
      return { formules: [], erreur: `Formule « ${libelle} » : le nombre de places doit être un entier entre 1 et 50.` };
    }

    libelles.add(libelle.toLocaleLowerCase("fr-CA"));
    formules.push({ libelle, prix, placesParFormule });
  }

  return { formules };
}

/** Transforme les formules enregistrées en texte éditable dans l'administration. */
export function formulesVersTexte(
  formules: { libelle: string; prix: number | string | { toString(): string }; placesParFormule: number; actif?: boolean }[],
): string {
  return formules
    .filter((f) => f.actif !== false)
    .map((f) => `${f.libelle} | ${Number(f.prix.toString())} | ${f.placesParFormule}`)
    .join("\n");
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
