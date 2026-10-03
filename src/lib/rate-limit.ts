// Limiteur de tentatives en mémoire (fenêtre glissante).
// Suffisant pour une seule instance du serveur ; à remplacer par Redis/Postgres si on passe à plusieurs instances.

type Entree = { horodatages: number[] };

const compteurs = new Map<string, Entree>();

/**
 * Enregistre une tentative pour `cle` et indique si elle est autorisée.
 * @param cle identifiant de la tentative, ex. `connexion:ip:1.2.3.4` ou `connexion:email:a@b.c`
 * @param limite nombre maximum de tentatives dans la fenêtre
 * @param fenetreMs durée de la fenêtre en millisecondes
 */
export function verifierLimite(cle: string, limite: number, fenetreMs: number) {
  const maintenant = Date.now();
  const entree = compteurs.get(cle) ?? { horodatages: [] };
  entree.horodatages = entree.horodatages.filter((t) => maintenant - t < fenetreMs);

  if (entree.horodatages.length >= limite) {
    compteurs.set(cle, entree);
    const reessayerDansMs = fenetreMs - (maintenant - entree.horodatages[0]);
    return { autorise: false as const, reessayerDansMs };
  }

  entree.horodatages.push(maintenant);
  compteurs.set(cle, entree);
  return { autorise: true as const, reessayerDansMs: 0 };
}

/** Efface les tentatives de `cle` (ex. après une connexion réussie). */
export function reinitialiserLimite(cle: string) {
  compteurs.delete(cle);
}
