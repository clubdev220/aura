import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { aPermission, estEquipe, type Permission } from "@/lib/permissions";
import type { Visibilite } from "@/generated/prisma/client";

/** État renvoyé par les formulaires d'administration (affiché via useActionState). */
export type EtatFormulaire = { erreur?: string; succes?: string } | undefined;

export const MESSAGE_ACCES_REFUSE = "Vous n'avez pas les droits nécessaires pour cette action.";

/**
 * Session d'un utilisateur connecté, sinon `null`.
 * Le rôle et le statut sont relus en base à chaque appel (callback `jwt` de src/lib/auth.ts) :
 * un compte supprimé, désactivé ou rétrogradé perd immédiatement ses droits.
 * Tant qu'un mot de passe temporaire n'est pas remplacé, aucune session n'est accordée.
 */
export async function sessionMembre(): Promise<Session | null> {
  const session = await auth();
  if (!session?.user?.id || session.user.doitChangerMotDePasse) return null;
  return session;
}

/** Session de l'utilisateur courant s'il dispose de la permission, sinon `null`. */
export async function sessionAvec(permission: Permission): Promise<Session | null> {
  const session = await sessionMembre();
  if (!session || !aPermission(session.user.role, permission)) return null;
  return session;
}

/** Comme `sessionAvec`, mais lève une erreur si l'accès est refusé (pour les server actions). */
export async function exigerPermission(permission: Permission): Promise<Session> {
  const session = await sessionAvec(permission);
  if (!session) throw new Error(MESSAGE_ACCES_REFUSE);
  return session;
}

/** Niveaux de visibilité accessibles selon la session (« ADMIN » = équipe d'administration). */
export function visibilitesAutorisees(session: Session | null): Visibilite[] {
  if (!session) return ["PUBLIC"];
  if (estEquipe(session.user.role)) return ["PUBLIC", "MEMBRES", "ADMIN"];
  return ["PUBLIC", "MEMBRES"];
}
