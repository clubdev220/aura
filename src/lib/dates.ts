// Gestion des dates dans le fuseau de l'association (Québec), indépendamment du fuseau du serveur.

export const FUSEAU = "America/Toronto";

/** Décalage (ms) du fuseau de l'association par rapport à UTC à un instant donné. */
function decalageFuseau(instant: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSEAU,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const v = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const local = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second"));
  return local - Math.floor(instant / 1000) * 1000;
}

/** Convertit une date/heure « murale » du Québec en instant UTC. */
function depuisHeureLocale(annee: number, mois: number, jour: number, heure: number, minute: number): Date {
  const naif = Date.UTC(annee, mois - 1, jour, heure, minute);
  let instant = naif - decalageFuseau(naif);
  // Second passage pour les changements d'heure.
  instant = naif - decalageFuseau(instant);
  return new Date(instant);
}

/** Analyse une valeur `<input type="datetime-local">` (AAAA-MM-JJTHH:MM) saisie à l'heure du Québec. */
export function analyserDateHeure(valeur: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(valeur);
  if (!m) return null;
  const [, a, mo, j, h, mi] = m.map(Number);
  if (mo < 1 || mo > 12 || j < 1 || j > 31 || h > 23 || mi > 59) return null;
  return depuisHeureLocale(a, mo, j, h, mi);
}

/** Analyse une valeur `<input type="date">` (AAAA-MM-JJ) ; `finDeJournee` place l'heure à 23 h 59. */
export function analyserDate(valeur: string, finDeJournee = false): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
  if (!m) return null;
  const [, a, mo, j] = m.map(Number);
  if (mo < 1 || mo > 12 || j < 1 || j > 31) return null;
  return finDeJournee ? depuisHeureLocale(a, mo, j, 23, 59) : depuisHeureLocale(a, mo, j, 0, 0);
}

function partiesLocales(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(date);
  const v = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return { a: v("year"), mo: v("month"), j: v("day"), h: v("hour"), mi: v("minute") };
}

/** Valeur pour pré-remplir un `<input type="datetime-local">`. */
export function versChampDateHeure(date: Date | null | undefined): string {
  if (!date) return "";
  const p = partiesLocales(date);
  return `${p.a}-${p.mo}-${p.j}T${p.h}:${p.mi}`;
}

/** Valeur pour pré-remplir un `<input type="date">`. */
export function versChampDate(date: Date | null | undefined): string {
  if (!date) return "";
  const p = partiesLocales(date);
  return `${p.a}-${p.mo}-${p.j}`;
}

/** « 1er janvier 2027 » : le premier du mois prend « er », comme le veut l'usage québécois. */
function premierDuMois(date: Date): string {
  return date.toLocaleDateString("fr-CA", { timeZone: FUSEAU, year: "numeric", month: "long", day: "numeric" }).replace(/^1 /, "1er ");
}

export function formaterDate(date: Date): string {
  return premierDuMois(date);
}

export function formaterDateHeure(date: Date): string {
  return date
    .toLocaleString("fr-CA", {
      timeZone: FUSEAU,
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(/^1 /, "1er ");
}

export function formaterHeure(date: Date): string {
  return date.toLocaleTimeString("fr-CA", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" });
}

/** Année civile courante dans le fuseau de l'association. */
export function anneeCourante(): number {
  return Number(partiesLocales(new Date()).a);
}
