// Stockage des documents internes, HORS du dossier public/.
// En production, DOCUMENTS_DIR doit pointer vers un volume Docker persistant.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const TAILLE_MAX_DOCUMENT = 10 * 1024 * 1024; // 10 Mo

type TypeAutorise = { mime: string; signature: (b: Buffer) => boolean; affichageDirect: boolean };

const estZip = (b: Buffer) => b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
const estPdf = (b: Buffer) => b.subarray(0, 5).toString("latin1") === "%PDF-";
const estPng = (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
const estJpeg = (b: Buffer) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const estWebp = (b: Buffer) =>
  b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP";

/** Liste blanche : extension → type MIME + vérification de la signature binaire du fichier. */
export const TYPES_AUTORISES: Record<string, TypeAutorise> = {
  pdf: { mime: "application/pdf", signature: estPdf, affichageDirect: true },
  png: { mime: "image/png", signature: estPng, affichageDirect: true },
  jpg: { mime: "image/jpeg", signature: estJpeg, affichageDirect: true },
  jpeg: { mime: "image/jpeg", signature: estJpeg, affichageDirect: true },
  webp: { mime: "image/webp", signature: estWebp, affichageDirect: true },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    signature: estZip,
    affichageDirect: false,
  },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    signature: estZip,
    affichageDirect: false,
  },
  pptx: {
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    signature: estZip,
    affichageDirect: false,
  },
  odt: { mime: "application/vnd.oasis.opendocument.text", signature: estZip, affichageDirect: false },
  ods: { mime: "application/vnd.oasis.opendocument.spreadsheet", signature: estZip, affichageDirect: false },
};

export const EXTENSIONS_ACCEPTEES = Object.keys(TYPES_AUTORISES)
  .map((e) => `.${e}`)
  .join(",");

/** Nom de fichier stocké : UUID v4 + extension de la liste blanche. Rien d'autre n'est accepté. */
const MOTIF_NOM_STOCKE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.([a-z0-9]{2,5})$/;

export function dossierDocuments(): string {
  // turbopackIgnore : dossier de données à l’exécution, exclu du traçage des fichiers du build.
  return path.resolve(/*turbopackIgnore: true*/ process.env.DOCUMENTS_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "storage", "documents"));
}

export function extensionDe(nom: string): string {
  const ext = path.extname(nom).slice(1).toLowerCase();
  return ext;
}

/**
 * Résout le chemin absolu d'un fichier stocké, en refusant toute valeur qui ne serait pas
 * exactement un nom régénéré (aucun séparateur, aucun « .. », extension autorisée).
 */
export function cheminSur(nomStocke: string): string | null {
  const m = MOTIF_NOM_STOCKE.exec(nomStocke);
  if (!m || !TYPES_AUTORISES[m[1]]) return null;
  const dossier = dossierDocuments();
  const chemin = path.resolve(/*turbopackIgnore: true*/ dossier, nomStocke);
  if (path.dirname(chemin) !== dossier) return null;
  return chemin;
}

export type ResultatValidation =
  | { ok: true; extension: string; mime: string }
  | { ok: false; erreur: string };

export function validerFichier(nom: string, contenu: Buffer): ResultatValidation {
  if (contenu.length === 0) return { ok: false, erreur: "Le fichier est vide." };
  if (contenu.length > TAILLE_MAX_DOCUMENT) return { ok: false, erreur: "Le fichier dépasse la taille maximale de 10 Mo." };
  const extension = extensionDe(nom);
  const type = TYPES_AUTORISES[extension];
  if (!type) {
    return {
      ok: false,
      erreur: `Type de fichier non autorisé. Formats acceptés : ${Object.keys(TYPES_AUTORISES).join(", ")}.`,
    };
  }
  if (!type.signature(contenu)) {
    return { ok: false, erreur: "Le contenu du fichier ne correspond pas à son extension." };
  }
  return { ok: true, extension, mime: type.mime };
}

/** Enregistre le fichier sous un nom régénéré et retourne ce nom. */
export async function enregistrerFichier(contenu: Buffer, extension: string): Promise<string> {
  const dossier = dossierDocuments();
  await mkdir(/*turbopackIgnore: true*/ dossier, { recursive: true });
  const nom = `${randomUUID()}.${extension}`;
  const chemin = cheminSur(nom);
  if (!chemin) throw new Error("Nom de fichier invalide.");
  await writeFile(/*turbopackIgnore: true*/ chemin, contenu, { flag: "wx", mode: 0o640 });
  return nom;
}

export async function lireFichier(nomStocke: string): Promise<Buffer | null> {
  const chemin = cheminSur(nomStocke);
  if (!chemin) return null;
  try {
    return await readFile(/*turbopackIgnore: true*/ chemin);
  } catch {
    return null;
  }
}

export async function supprimerFichier(nomStocke: string): Promise<void> {
  const chemin = cheminSur(nomStocke);
  if (!chemin) return;
  try {
    await unlink(/*turbopackIgnore: true*/ chemin);
  } catch {
    // Fichier déjà absent : rien à faire.
  }
}

/** Nettoie le nom d'origine pour l'en-tête Content-Disposition. */
export function nomTelechargement(titre: string, nomOriginal: string | null, extension: string): string {
  const base = (nomOriginal ? path.basename(nomOriginal) : titre).replace(/\.[^.]*$/, "");
  const propre = Array.from(base)
    .map((c) => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 || '"\\/:*?<>|'.includes(c) ? " " : c))
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return `${propre || "document"}.${extension}`;
}
