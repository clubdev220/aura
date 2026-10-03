// Reçu PDF d'une cotisation payée : pour le membre concerné ou pour la trésorerie.

import { sessionMembre } from "@/lib/autorisation";
import { aPermission } from "@/lib/permissions";
import { chargerCotisationPourRecu, genererRecuPdf } from "@/lib/recu-pdf";

function refus(statut: number, message: string) {
  return new Response(message, { status: statut, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });
}

export async function GET(_request: Request, ctx: RouteContext<"/api/cotisations/[id]/recu">) {
  const session = await sessionMembre();
  if (!session) return refus(401, "Connexion requise.");
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return refus(404, "Reçu introuvable.");

  const c = await chargerCotisationPourRecu(id);
  // Même réponse si la cotisation n'existe pas ou appartient à quelqu'un d'autre.
  const autorise = c && (c.membre.userId === session.user.id || aPermission(session.user.role, "cotisations.gerer"));
  if (!c || !autorise) return refus(404, "Reçu introuvable.");
  if (c.statut !== "PAYEE" || !c.numeroRecu) return refus(409, "Ce reçu n'est disponible qu'une fois la cotisation payée.");

  const octets = await genererRecuPdf(c);
  return new Response(new Uint8Array(octets), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="recu-${c.numeroRecu}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
