// Téléversement d'une image d'événement (affiche ou photo d'ambiance) depuis l'administration.

import { sessionAvec } from "@/lib/autorisation";
import { enregistrerImage, TAILLE_MAX_IMAGE } from "@/lib/images-evenements";

const reponse = (corps: object, status = 200) => Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const session = await sessionAvec("evenements.gerer");
  if (!session) return reponse({ erreur: "Accès refusé." }, 403);

  const longueur = Number(request.headers.get("content-length") ?? "0");
  if (longueur > TAILLE_MAX_IMAGE + 64 * 1024) return reponse({ erreur: "L'image dépasse 8 Mo : réduisez-la avant de la téléverser." }, 413);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return reponse({ erreur: "Envoi illisible. Réessayez." }, 400);
  }
  const fichier = formData.get("fichier");
  if (!(fichier instanceof File)) return reponse({ erreur: "Aucune image reçue." }, 400);

  const resultat = await enregistrerImage(fichier.name, Buffer.from(await fichier.arrayBuffer()));
  if ("erreur" in resultat) return reponse(resultat, 400);
  return reponse(resultat);
}
