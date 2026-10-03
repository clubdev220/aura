const DESTINATION_PAR_DEFAUT = "/membres";

/**
 * Retourne `valeur` uniquement s'il s'agit d'un chemin relatif interne au site
 * (ex. `/membres/annuaire?x=1`), sinon la destination par défaut.
 * Refuse les URL absolues, les URL « protocol-relative » (`//evil.com`, `/\evil.com`),
 * les antislashs et les caractères de contrôle.
 */
export function cheminInterneSur(valeur: unknown, defaut = DESTINATION_PAR_DEFAUT): string {
  if (typeof valeur !== "string") return defaut;
  if (valeur.length === 0 || valeur.length > 512) return defaut;
  if (!valeur.startsWith("/") || valeur.startsWith("//")) return defaut;
  if (valeur.includes("\\")) return defaut;
  if (/[\u0000-\u001f\u007f]/.test(valeur)) return defaut;

  // Vérification finale : l'URL résolue doit rester sur la même origine.
  try {
    const base = "http://interne.invalid";
    const url = new URL(valeur, base);
    if (url.origin !== base) return defaut;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return defaut;
  }
}
