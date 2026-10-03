// Désabonnement en un clic depuis la messagerie (en-tête List-Unsubscribe-Post, RFC 8058).
// Un simple GET (aperçu de lien, antivirus) ne désabonne pas : il renvoie vers la page de confirmation.

import { prisma } from "@/lib/prisma";
import { TYPES_ANNONCE, verifierDesabonnement } from "@/lib/notifications";

function parametres(request: Request) {
  const q = new URL(request.url).searchParams;
  return { m: q.get("m") ?? "", t: q.get("t") ?? "", s: q.get("s") ?? "", q };
}

export async function GET(request: Request) {
  const { q } = parametres(request);
  return Response.redirect(new URL(`/desabonnement?${q}`, request.url), 303);
}

export async function POST(request: Request) {
  const { m, t, s } = parametres(request);
  if (!/^[a-z0-9]{10,40}$/i.test(m) || !verifierDesabonnement(m, t, s)) {
    return new Response("Lien de désabonnement invalide.", { status: 400 });
  }
  await prisma.membre.updateMany({ where: { id: m }, data: { [TYPES_ANNONCE[t].champ]: false } });
  return new Response("Désabonnement enregistré.", { status: 200 });
}
