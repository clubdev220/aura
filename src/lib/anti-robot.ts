import { createHmac, timingSafeEqual } from "node:crypto";

// Horodatage signé placé dans un champ caché d'un formulaire public : il permet de vérifier
// le délai de remplissage sans que le client puisse le falsifier.

function signer(valeur: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET n'est pas défini.");
  return createHmac("sha256", secret).update(`formulaire:${valeur}`).digest("base64url");
}

export function creerJetonFormulaire(maintenant = Date.now()) {
  const horodatage = String(maintenant);
  return `${horodatage}.${signer(horodatage)}`;
}

/** Renvoie l'âge du jeton en millisecondes, ou `null` s'il est absent ou falsifié. */
export function ageJetonFormulaire(jeton: string, maintenant = Date.now()): number | null {
  const [horodatage, signature] = jeton.split(".");
  if (!horodatage || !signature || !/^\d{1,16}$/.test(horodatage)) return null;

  const attendue = Buffer.from(signer(horodatage));
  const recue = Buffer.from(signature);
  if (attendue.length !== recue.length || !timingSafeEqual(attendue, recue)) return null;

  return maintenant - Number(horodatage);
}
