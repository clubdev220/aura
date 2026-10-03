// Garde-fous de l'administration des comptes.

import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/permissions";

/** Vrai si ce compte est le dernier administrateur actif (le retirer bloquerait l'administration). */
export async function estDernierAdministrateurActif(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, membre: { select: { statut: true } } },
  });
  if (!user || user.role !== "ADMIN" || (user.membre && user.membre.statut !== "ACTIF")) return false;
  const autres = await prisma.user.count({
    where: {
      id: { not: userId },
      role: "ADMIN",
      OR: [{ membre: { is: null } }, { membre: { is: { statut: "ACTIF" } } }],
    },
  });
  return autres === 0;
}

export const MESSAGE_DERNIER_ADMIN =
  "Impossible : c'est le dernier administrateur actif. Nommez d'abord un autre administrateur.";

/**
 * Seul un administrateur peut modifier, changer le statut ou supprimer le compte d'un membre de
 * l'équipe (Secrétariat, Trésorier, Communication, Administrateur) : sinon, un rôle limité pourrait
 * par exemple changer le courriel d'un administrateur et prendre le contrôle de son compte.
 */
export function peutGererCompte(session: Session, roleCible: Role): boolean {
  return session.user.role === "ADMIN" || roleCible === "MEMBRE";
}

export const MESSAGE_COMPTE_EQUIPE = "Seul un administrateur peut modifier le compte d'un membre de l'équipe.";
