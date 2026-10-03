import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Visibilite } from "@/generated/prisma/client";

/** État renvoyé par les formulaires d'administration (affiché via useActionState). */
export type EtatFormulaire = { erreur?: string; succes?: string } | undefined;

export const MESSAGE_ACCES_ADMIN = "Accès réservé aux administrateurs.";

/**
 * Vérifie côté serveur que l'utilisateur courant est administrateur.
 * Le rôle est relu en base : un compte supprimé ou rétrogradé depuis l'émission
 * de son jeton de session perd immédiatement l'accès.
 * Retourne la session si l'accès est autorisé, sinon `null`.
 */
export async function sessionAdmin(): Promise<Session | null> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN" || session.user.doitChangerMotDePasse) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (user?.role !== "ADMIN") return null;
  return session;
}

/** Comme `sessionAdmin`, mais lève une erreur si l'accès est refusé (pour les server actions). */
export async function exigerAdmin(): Promise<Session> {
  const session = await sessionAdmin();
  if (!session) throw new Error(MESSAGE_ACCES_ADMIN);
  return session;
}

/** Retourne la session d'un utilisateur connecté dont le compte existe toujours, sinon `null`. */
export async function sessionMembre(): Promise<Session | null> {
  const session = await auth();
  if (!session?.user?.id || session.user.doitChangerMotDePasse) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (!user) return null;
  return { ...session, user: { ...session.user, role: user.role } };
}

/** Niveaux de visibilité accessibles selon la session. */
export function visibilitesAutorisees(session: Session | null): Visibilite[] {
  if (!session) return ["PUBLIC"];
  if (session.user.role === "ADMIN") return ["PUBLIC", "MEMBRES", "ADMIN"];
  return ["PUBLIC", "MEMBRES"];
}
