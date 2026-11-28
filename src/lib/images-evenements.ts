// Images des événements (affiche, photo d'ambiance) téléversées depuis l'administration.
// Stockées dans le volume persistant des documents (sous-dossier dédié), servies publiquement par /api/images/<nom>.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { dossierDocuments, TYPES_AUTORISES } from "@/lib/documents";

export const TAILLE_MAX_IMAGE = 8 * 1024 * 1024; // 8 Mo
const EXTENSIONS_IMAGE = ["jpg", "jpeg", "png", "webp"] as const;
export const ACCEPT_IMAGES = "image/jpeg,image/png,image/webp";

/** Adresse publique d'une image téléversée. */
export const PREFIXE_URL_IMAGE = "/api/images/";
const MOTIF_NOM = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/;

function dossierImages(): string {
  return path.join(/*turbopackIgnore: true*/ dossierDocuments(), "images-evenements");
}

/** Chemin absolu d'une image, ou null si le nom n'est pas exactement un nom généré. */
function cheminImage(nom: string): string | null {
  if (!MOTIF_NOM.test(nom)) return null;
  const dossier = dossierImages();
  const chemin = path.resolve(/*turbopackIgnore: true*/ dossier, nom);
  return path.dirname(chemin) === dossier ? chemin : null;
}

/** Accepte une image du site (/images/…) ou une image téléversée (/api/images/<nom>). */
export function estCheminImageValide(valeur: string): boolean {
  if (valeur.startsWith(PREFIXE_URL_IMAGE)) return MOTIF_NOM.test(valeur.slice(PREFIXE_URL_IMAGE.length));
  return /^\/images\/[A-Za-z0-9/_.-]+\.(jpe?g|png|webp|avif)$/i.test(valeur) && !valeur.includes("..");
}

export async function enregistrerImage(nomOriginal: string, contenu: Buffer): Promise<{ url: string } | { erreur: string }> {
  if (contenu.length === 0) return { erreur: "Le fichier est vide." };
  if (contenu.length > TAILLE_MAX_IMAGE) return { erreur: "L'image dépasse 8 Mo : réduisez-la avant de la téléverser." };
  const extension = path.extname(nomOriginal).slice(1).toLowerCase();
  if (!(EXTENSIONS_IMAGE as readonly string[]).includes(extension)) {
    return { erreur: "Format non accepté : choisissez une image JPG, PNG ou WebP." };
  }
  if (!TYPES_AUTORISES[extension].signature(contenu)) return { erreur: "Le contenu du fichier ne correspond pas à une image valide." };

  await mkdir(/*turbopackIgnore: true*/ dossierImages(), { recursive: true });
  const nom = `${randomUUID()}.${extension}`;
  const chemin = cheminImage(nom);
  if (!chemin) return { erreur: "Nom de fichier invalide." };
  await writeFile(/*turbopackIgnore: true*/ chemin, contenu, { flag: "wx", mode: 0o644 });
  return { url: `${PREFIXE_URL_IMAGE}${nom}` };
}

export async function lireImage(nom: string): Promise<{ contenu: Buffer; mime: string } | null> {
  const chemin = cheminImage(nom);
  if (!chemin) return null;
  try {
    const extension = path.extname(nom).slice(1);
    return { contenu: await readFile(/*turbopackIgnore: true*/ chemin), mime: TYPES_AUTORISES[extension].mime };
  } catch {
    return null;
  }
}
