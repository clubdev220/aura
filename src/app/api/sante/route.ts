// Contrôle de santé (Docker, Coolify) : le serveur répond et la base est joignable.
// Ne révèle aucune information de configuration.

import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ statut: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ statut: "base indisponible" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
