// Téléchargement du billet PDF (code QR) : uniquement pour une inscription payée.

import { chargerInscriptionPourBillet, genererBilletPdf } from "@/lib/billet-pdf";

export async function GET(_request: Request, ctx: RouteContext<"/evenements/[id]/billet/[code]/pdf">) {
  const { id, code } = await ctx.params;
  const inscription = await chargerInscriptionPourBillet(decodeURIComponent(code));
  if (!inscription || inscription.evenementId !== id || inscription.statut !== "PAYEE") {
    return new Response("Billet introuvable ou paiement non confirmé.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new Response(new Uint8Array(await genererBilletPdf(inscription)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="billet-${inscription.code}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
