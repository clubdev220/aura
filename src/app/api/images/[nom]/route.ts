// Images publiques des événements téléversées depuis l'administration.

import { lireImage } from "@/lib/images-evenements";

export async function GET(_request: Request, ctx: RouteContext<"/api/images/[nom]">) {
  const { nom } = await ctx.params;
  const image = await lireImage(nom);
  if (!image) return new Response("Image introuvable.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(new Uint8Array(image.contenu), {
    headers: {
      "Content-Type": image.mime,
      // Le nom est unique et jamais réutilisé : l'image peut être mise en cache longtemps.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
