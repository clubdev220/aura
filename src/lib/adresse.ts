// Adresse résidentielle d'un membre : listes de référence et validation (côté serveur).
// Pour le Canada : province et code postal obligatoires ; ailleurs : région et code postal libres.

export const PAYS_CANADA = "Canada";

export const PROVINCES_CANADA = {
  AB: "Alberta",
  BC: "Colombie-Britannique",
  MB: "Manitoba",
  NB: "Nouveau-Brunswick",
  NL: "Terre-Neuve-et-Labrador",
  NS: "Nouvelle-Écosse",
  NT: "Territoires du Nord-Ouest",
  NU: "Nunavut",
  ON: "Ontario",
  PE: "Île-du-Prince-Édouard",
  QC: "Québec",
  SK: "Saskatchewan",
  YT: "Yukon",
} as const;
export type CodeProvince = keyof typeof PROVINCES_CANADA;
export const CODES_PROVINCE = Object.keys(PROVINCES_CANADA) as CodeProvince[];

const AUTRES_PAYS = [
  "Afghanistan", "Afrique du Sud", "Albanie", "Algérie", "Allemagne", "Andorre", "Angola", "Antigua-et-Barbuda",
  "Arabie saoudite", "Argentine", "Arménie", "Australie", "Autriche", "Azerbaïdjan", "Bahamas", "Bahreïn",
  "Bangladesh", "Barbade", "Belgique", "Belize", "Bénin", "Bhoutan", "Biélorussie", "Birmanie", "Bolivie",
  "Bosnie-Herzégovine", "Botswana", "Brésil", "Brunéi", "Bulgarie", "Burkina Faso", "Burundi", "Cambodge",
  "Cameroun", "Cap-Vert", "Chili", "Chine", "Chypre", "Colombie", "Comores", "Corée du Nord", "Corée du Sud",
  "Costa Rica", "Côte d'Ivoire", "Croatie", "Cuba", "Danemark", "Djibouti", "Dominique", "Égypte",
  "Émirats arabes unis", "Équateur", "Érythrée", "Espagne", "Estonie", "Eswatini", "États-Unis", "Éthiopie",
  "Fidji", "Finlande", "Gabon", "Gambie", "Géorgie", "Ghana", "Grèce", "Grenade", "Guadeloupe", "Guatemala",
  "Guinée", "Guinée-Bissau", "Guinée équatoriale", "Guyana", "Guyane française", "Haïti", "Honduras",
  "Hong Kong", "Hongrie", "Île Maurice", "Îles Marshall", "Îles Salomon", "Inde", "Indonésie", "Irak", "Iran",
  "Irlande", "Islande", "Israël", "Italie", "Jamaïque", "Japon", "Jordanie", "Kazakhstan", "Kenya",
  "Kirghizistan", "Kiribati", "Kosovo", "Koweït", "La Réunion", "Laos", "Lesotho", "Lettonie", "Liban",
  "Libéria", "Libye", "Liechtenstein", "Lituanie", "Luxembourg", "Macédoine du Nord", "Madagascar", "Malaisie",
  "Malawi", "Maldives", "Mali", "Malte", "Maroc", "Martinique", "Mauritanie", "Mayotte", "Mexique",
  "Micronésie", "Moldavie", "Monaco", "Mongolie", "Monténégro", "Mozambique", "Namibie", "Nauru", "Népal",
  "Nicaragua", "Niger", "Nigéria", "Norvège", "Nouvelle-Calédonie", "Nouvelle-Zélande", "Oman", "Ouganda",
  "Ouzbékistan", "Pakistan", "Palaos", "Palestine", "Panama", "Papouasie-Nouvelle-Guinée", "Paraguay",
  "Pays-Bas", "Pérou", "Philippines", "Pologne", "Polynésie française", "Porto Rico", "Portugal", "Qatar",
  "République centrafricaine", "République démocratique du Congo", "République dominicaine",
  "République du Congo", "République tchèque", "Roumanie", "Royaume-Uni", "Russie", "Rwanda",
  "Saint-Christophe-et-Niévès", "Saint-Marin", "Saint-Pierre-et-Miquelon", "Saint-Vincent-et-les-Grenadines",
  "Sainte-Lucie", "Salvador", "Samoa", "Sao Tomé-et-Principe", "Sénégal", "Serbie", "Seychelles",
  "Sierra Leone", "Singapour", "Slovaquie", "Slovénie", "Somalie", "Soudan", "Soudan du Sud", "Sri Lanka",
  "Suède", "Suisse", "Suriname", "Syrie", "Tadjikistan", "Taïwan", "Tanzanie", "Tchad", "Thaïlande",
  "Timor oriental", "Togo", "Tonga", "Trinité-et-Tobago", "Tunisie", "Turkménistan", "Turquie", "Tuvalu",
  "Ukraine", "Uruguay", "Vanuatu", "Vatican", "Venezuela", "Viêt Nam", "Yémen", "Zambie", "Zimbabwe",
];

/** Canada et France en tête (la plupart des membres), puis les autres pays par ordre alphabétique. */
export const PAYS: readonly string[] = [
  PAYS_CANADA,
  "France",
  ...[...AUTRES_PAYS].sort((a, b) => a.localeCompare(b, "fr")),
];

// Lettres autorisées par Postes Canada : ni D, F, I, O, Q, U ; ni W ni Z en première position.
const CODE_POSTAL_CANADIEN = /^[ABCEGHJKLMNPRSTVXY][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9]$/;
const CODE_POSTAL_AUTRE = /^[A-Za-z0-9][A-Za-z0-9 -]{0,19}$/;

/** « g1a1a1 » → « G1A 1A1 » ; renvoie null si le format n'est pas celui d'un code postal canadien. */
export function normaliserCodePostalCanadien(valeur: string): string | null {
  const compact = valeur.replace(/[\s-]/g, "").toUpperCase();
  return CODE_POSTAL_CANADIEN.test(compact) ? `${compact.slice(0, 3)} ${compact.slice(3)}` : null;
}

export type EntreeAdresse = {
  adresseLigne1: string;
  adresseLigne2: string;
  ville: string;
  region: string;
  codePostal: string;
  pays: string;
};

export type AdresseValidee = {
  adresseLigne1: string | null;
  adresseLigne2: string | null;
  ville: string | null;
  region: string | null;
  codePostal: string | null;
  pays: string | null;
};

type Resultat = { ok: true; adresse: AdresseValidee } | { ok: false; erreur: string };

const propre = (v: string) => v.trim().replace(/\s+/g, " ");

export function lireAdresse(formData: FormData): EntreeAdresse {
  const champ = (nom: string) => String(formData.get(nom) ?? "");
  return {
    adresseLigne1: champ("adresseLigne1"),
    adresseLigne2: champ("adresseLigne2"),
    ville: champ("ville"),
    region: champ("region"),
    codePostal: champ("codePostal"),
    pays: champ("pays"),
  };
}

/**
 * Valide et normalise une adresse. L'adresse est facultative, mais dès qu'on renseigne la rue, le complément ou le code
 * postal elle doit être complète. Les anciennes fiches (ville et pays seuls) restent modifiables sans adresse complète.
 *
 * @param paysActuel valeur déjà enregistrée : acceptée même si absente de la liste (anciennes saisies libres).
 * @param ignorerSansAdresse à la création : sans rue, ville ni code postal, rien n'est enregistré (le pays et la
 *   province préremplis ne sont alors pas retenus).
 */
export function validerAdresse(
  entree: EntreeAdresse,
  options: { paysActuel?: string | null; ignorerSansAdresse?: boolean } = {},
): Resultat {
  const ligne1 = propre(entree.adresseLigne1);
  const ligne2 = propre(entree.adresseLigne2);
  const ville = propre(entree.ville);
  const region = propre(entree.region);
  const codePostal = propre(entree.codePostal);
  const pays = propre(entree.pays);

  const limites: [string, string, number][] = [
    ["L'adresse", ligne1, 150],
    ["Le complément d'adresse", ligne2, 150],
    ["La ville", ville, 100],
    ["La province ou région", region, 100],
    ["Le code postal", codePostal, 20],
    ["Le pays", pays, 100],
  ];
  for (const [libelle, valeur, max] of limites) {
    if (valeur.length > max) return { ok: false, erreur: `${libelle} est trop long (${max} caractères maximum).` };
  }

  const aucun: AdresseValidee = { adresseLigne1: null, adresseLigne2: null, ville: null, region: null, codePostal: null, pays: null };
  if (options.ignorerSansAdresse && !ligne1 && !ligne2 && !ville && !codePostal) return { ok: true, adresse: aucun };

  if (pays && !PAYS.includes(pays) && pays !== options.paysActuel) return { ok: false, erreur: "Pays invalide : choisissez-le dans la liste." };

  const estCanada = pays === PAYS_CANADA;
  const adresseDetaillee = Boolean(ligne1 || ligne2 || codePostal);

  if (adresseDetaillee) {
    if (!ligne1) return { ok: false, erreur: "L'adresse (numéro et rue) est requise lorsque le code postal ou le complément est renseigné." };
    if (!ville) return { ok: false, erreur: "La ville est requise pour une adresse complète." };
    if (!pays) return { ok: false, erreur: "Le pays est requis pour une adresse complète." };
  }

  if (estCanada && region && !(region in PROVINCES_CANADA)) return { ok: false, erreur: "Province invalide : choisissez-la dans la liste." };
  if (estCanada && adresseDetaillee && !region) return { ok: false, erreur: "La province est requise pour une adresse au Canada." };

  let codePostalFinal: string | null = codePostal || null;
  if (estCanada && adresseDetaillee) {
    codePostalFinal = normaliserCodePostalCanadien(codePostal);
    if (!codePostalFinal) return { ok: false, erreur: "Code postal canadien invalide (format attendu : A1A 1A1)." };
  } else if (codePostal && !CODE_POSTAL_AUTRE.test(codePostal)) {
    return { ok: false, erreur: "Code postal invalide (lettres, chiffres, espaces et traits d'union seulement)." };
  }

  return {
    ok: true,
    adresse: {
      adresseLigne1: ligne1 || null,
      adresseLigne2: ligne2 || null,
      ville: ville || null,
      region: region || null,
      codePostal: codePostalFinal,
      pays: pays || null,
    },
  };
}
