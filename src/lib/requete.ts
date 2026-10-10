import { headers } from "next/headers";

/**
 * Adresse IP du client, pour la limitation des tentatives.
 * On lit la DERNIÈRE entrée de X-Forwarded-For : c'est celle ajoutée par notre reverse proxy. Les entrées
 * précédentes sont fournies par le client et peuvent être falsifiées pour contourner les limites.
 * (Même règle que la connexion dans src/lib/auth.ts.)
 */
export async function adresseIpClient() {
  const h = await headers();
  const transmise = h.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return transmise || h.get("x-real-ip")?.trim() || "inconnue";
}

/** Formate un délai d'attente en minutes lisibles. */
export function delaiEnMinutes(ms: number) {
  return Math.max(1, Math.ceil(ms / 60_000));
}
