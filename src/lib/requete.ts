import { headers } from "next/headers";

/**
 * Adresse IP du client, pour la limitation des tentatives.
 * Derrière un proxy inverse (Nginx, Caddy…), celui-ci doit écraser X-Forwarded-For / X-Real-IP,
 * sinon la valeur peut être falsifiée par le client.
 */
export async function adresseIpClient() {
  const h = await headers();
  const transmise = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return transmise || h.get("x-real-ip")?.trim() || "inconnue";
}

/** Formate un délai d'attente en minutes lisibles. */
export function delaiEnMinutes(ms: number) {
  return Math.max(1, Math.ceil(ms / 60_000));
}
