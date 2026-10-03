import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";

export const LONGUEUR_MIN_MOT_DE_PASSE = 12;
const COUT_BCRYPT = 12;

/** Nouveau mot de passe : au moins 12 caractères, au plus 72 octets (limite de bcrypt). */
export const schemaNouveauMotDePasse = z
  .string()
  .min(LONGUEUR_MIN_MOT_DE_PASSE, `Le mot de passe doit contenir au moins ${LONGUEUR_MIN_MOT_DE_PASSE} caractères.`)
  .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "Le mot de passe est trop long (72 octets au maximum).");

/** Nouveau mot de passe + confirmation identique. */
export const schemaChoixMotDePasse = z
  .object({
    nouveau: schemaNouveauMotDePasse,
    confirmation: z.string(),
  })
  .refine((d) => d.nouveau === d.confirmation, {
    message: "La confirmation ne correspond pas au nouveau mot de passe.",
    path: ["confirmation"],
  });

export function hacherMotDePasse(motDePasse: string) {
  return bcrypt.hash(motDePasse, COUT_BCRYPT);
}

export function verifierMotDePasse(motDePasse: string, hash: string) {
  return bcrypt.compare(motDePasse, hash);
}

/** Jeton aléatoire (256 bits) à transmettre par courriel ; seul son hachage est stocké. */
export function genererJeton() {
  return randomBytes(32).toString("base64url");
}

export function hacherJeton(jeton: string) {
  return createHash("sha256").update(jeton).digest("hex");
}

/** Premier message d'erreur d'une validation zod. */
export function premiereErreur(erreur: z.ZodError) {
  return erreur.issues[0]?.message ?? "Données invalides.";
}
