import { auth } from "@/lib/auth";

/** État renvoyé par les formulaires d'administration (affiché via useActionState). */
export type EtatFormulaire = { erreur?: string; succes?: string } | undefined;

export const MESSAGE_ACCES_ADMIN = "Accès réservé aux administrateurs.";

/**
 * Retourne la session si l'utilisateur courant est administrateur, sinon null.
 * Le rôle est relu en base à chaque appel (voir le callback `jwt` de src/lib/auth.ts).
 */
export async function sessionAdmin() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return null;
  return session;
}
