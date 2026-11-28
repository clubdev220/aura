// Rôles et permissions de l'espace membres.
// Module sans dépendance serveur : utilisable aussi côté client (menu) et dans le proxy.

export const ROLES = ["ADMIN", "SECRETARIAT", "TRESORIER", "COMMUNICATION", "MEMBRE"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "apercu.voir",
  "membres.voir",
  "membres.modifier",
  "membres.supprimer",
  "membres.roles",
  "adhesions.valider",
  "cotisations.gerer",
  "export.membres",
  "export.cotisations",
  "actualites.gerer",
  "evenements.gerer",
  "evenements.inscriptions",
  "evenements.accueil",
  "documents.gerer",
  "conseil.gerer",
  "journal.voir",
  "parametres.gerer",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const MATRICE: Record<Role, readonly Permission[]> = {
  ADMIN: PERMISSIONS,
  SECRETARIAT: ["apercu.voir", "membres.voir", "membres.modifier", "adhesions.valider", "export.membres", "documents.gerer"],
  TRESORIER: ["apercu.voir", "cotisations.gerer", "export.cotisations", "parametres.gerer", "evenements.inscriptions", "evenements.accueil"],
  COMMUNICATION: ["actualites.gerer", "evenements.gerer", "evenements.inscriptions", "evenements.accueil", "documents.gerer"],
  MEMBRE: [],
};

export const LIBELLES_ROLE: Record<Role, string> = {
  ADMIN: "Administrateur",
  SECRETARIAT: "Secrétariat",
  TRESORIER: "Trésorier",
  COMMUNICATION: "Communication",
  MEMBRE: "Membre",
};

export const DESCRIPTIONS_ROLE: Record<Role, string> = {
  ADMIN: "Tous les droits, y compris l'attribution des rôles, la suppression de membres, le conseil et le journal.",
  SECRETARIAT: "Demandes d'adhésion, fiches des membres, documents internes et export de la liste des membres.",
  TRESORIER: "Adhésions et cotisations, validation des paiements (cotisations et inscriptions aux événements), exports et paramètres de paiement.",
  COMMUNICATION: "Actualités, événements (inscriptions et billets compris) et documents internes.",
  MEMBRE: "Consultation : tableau de bord, annuaire, actualités, événements, documents et Mon compte.",
};

export function estRole(valeur: unknown): valeur is Role {
  return typeof valeur === "string" && (ROLES as readonly string[]).includes(valeur);
}

export function permissionsDe(role: Role | null | undefined): readonly Permission[] {
  return role && estRole(role) ? MATRICE[role] : [];
}

export function aPermission(role: Role | null | undefined, permission: Permission): boolean {
  return permissionsDe(role).includes(permission);
}

/** Fait partie de l'équipe d'administration (tout rôle autre que « Membre »). */
export function estEquipe(role: Role | null | undefined): boolean {
  return !!role && role !== "MEMBRE" && estRole(role);
}

/**
 * Permission requise pour chaque zone de l'administration.
 * La règle dont le préfixe est le plus long l'emporte ; une zone inconnue exige le rôle Administrateur.
 */
const REGLES_ADMINISTRATION: [string, Permission][] = [
  ["/membres/administration", "membres.voir"],
  ["/membres/administration/membres", "membres.modifier"],
  ["/membres/administration/adhesions", "adhesions.valider"],
  ["/membres/administration/cotisations", "cotisations.gerer"],
  ["/membres/administration/actualites", "actualites.gerer"],
  ["/membres/administration/evenements", "evenements.gerer"],
  ["/membres/administration/inscriptions", "evenements.inscriptions"],
  ["/membres/administration/documents", "documents.gerer"],
  ["/membres/administration/conseil", "conseil.gerer"],
  ["/membres/administration/apercu", "apercu.voir"],
  ["/membres/administration/journal", "journal.voir"],
  ["/membres/administration/parametres", "parametres.gerer"],
  ["/membres/administration/courriels", "journal.voir"],
];

/** Indique si le rôle peut ouvrir ce chemin de l'administration. */
export function peutAcceder(role: Role | null | undefined, chemin: string): boolean {
  const racine = REGLES_ADMINISTRATION[0][0];
  const regle = REGLES_ADMINISTRATION.filter(([prefixe]) =>
    // La racine (liste des membres) ne couvre qu'elle-même, pas les sous-pages inconnues.
    prefixe === racine ? chemin === racine : chemin === prefixe || chemin.startsWith(`${prefixe}/`),
  ).sort(
    (a, b) => b[0].length - a[0].length,
  )[0];
  if (!regle) return role === "ADMIN";
  return aPermission(role, regle[1]);
}
