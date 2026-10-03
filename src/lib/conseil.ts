import type { Prisma } from "@/generated/prisma/client";
import { ORDRE_POSTES } from "@/lib/contenu";
import { prisma } from "@/lib/prisma";

/** Condition Prisma : mandat en cours à l'instant donné. */
export function filtreMandatActif(maintenant: Date): Prisma.RoleCAWhereInput {
  return {
    mandatDebut: { lte: maintenant },
    OR: [{ mandatFin: null }, { mandatFin: { gte: maintenant } }],
  };
}

/** Postes actifs du conseil d'administration (membres actifs seulement), triés par poste puis nom. */
export async function conseilActif() {
  const maintenant = new Date();
  const roles = await prisma.roleCA.findMany({
    where: { ...filtreMandatActif(maintenant), membre: { statut: "ACTIF" } },
    select: {
      id: true,
      poste: true,
      mandatDebut: true,
      mandatFin: true,
      membre: { select: { id: true, prenom: true, nom: true, conseilNomPublic: true } },
    },
  });
  return roles.sort(
    (a, b) =>
      ORDRE_POSTES.indexOf(a.poste) - ORDRE_POSTES.indexOf(b.poste) ||
      a.membre.nom.localeCompare(b.membre.nom, "fr") ||
      a.membre.prenom.localeCompare(b.membre.prenom, "fr"),
  );
}
