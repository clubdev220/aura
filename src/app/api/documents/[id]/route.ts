// Téléchargement protégé d'un document interne : session obligatoire + contrôle de visibilité.
// Le fichier est retrouvé par l'identifiant en base, jamais par un chemin fourni par le client.

import { sessionMembre } from "@/lib/autorisation";
import { estEquipe } from "@/lib/permissions";
import { TYPES_AUTORISES, extensionDe, lireFichier, nomTelechargement } from "@/lib/documents";
import { prisma } from "@/lib/prisma";

const ENTETES_SECURITE = {
  "Cache-Control": "private, no-store",
  // Seuls PDF et images (liste blanche, type MIME imposé) peuvent s'afficher dans le navigateur.
  "X-Content-Type-Options": "nosniff",
};

function refus(statut: number, message: string) {
  return new Response(message, { status: statut, headers: { "Content-Type": "text/plain; charset=utf-8", ...ENTETES_SECURITE } });
}

export async function GET(request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const session = await sessionMembre();
  if (!session) return refus(401, "Connexion requise.");

  const { id } = await ctx.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return refus(404, "Document introuvable.");

  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) return refus(404, "Document introuvable.");
  if (document.visibilite === "ADMIN" && !estEquipe(session.user.role)) return refus(404, "Document introuvable.");

  const extension = extensionDe(document.cheminFichier);
  const type = TYPES_AUTORISES[extension];
  const contenu = type ? await lireFichier(document.cheminFichier) : null;
  if (!type || !contenu) return refus(404, "Fichier introuvable sur le serveur.");

  const nom = nomTelechargement(document.titre, document.nomOriginal, extension);
  const nomAscii = nom.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/"/g, "") || `document.${extension}`;
  const forcerTelechargement = new URL(request.url).searchParams.has("telecharger") || !type.affichageDirect;

  return new Response(new Uint8Array(contenu), {
    headers: {
      ...ENTETES_SECURITE,
      "Content-Type": type.mime,
      "Content-Length": String(contenu.length),
      "Content-Disposition": `${forcerTelechargement ? "attachment" : "inline"}; filename="${nomAscii}"; filename*=UTF-8''${encodeURIComponent(nom)}`,
    },
  });
}
