import { prisma } from "@/lib/prisma";
import { hacherJeton } from "@/lib/mot-de-passe";

// Module serveur ordinaire (pas une Server Action) : ne pas l'exposer au client.

/** Renvoie le jeton s'il existe, n'a pas servi et n'a pas expiré ; sinon `null`. */
export async function trouverJetonValide(jeton: string) {
  if (!jeton || jeton.length > 200) return null;
  const enregistrement = await prisma.jetonReinitialisation.findUnique({
    where: { hashJeton: hacherJeton(jeton) },
    select: { id: true, userId: true, expireLe: true, utiliseLe: true },
  });
  if (!enregistrement || enregistrement.utiliseLe || enregistrement.expireLe <= new Date()) return null;
  return enregistrement;
}
