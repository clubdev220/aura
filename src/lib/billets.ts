import { randomInt } from "node:crypto";
import QRCode from "qrcode";
import type { StatutInscriptionPublique } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { urlSite } from "@/lib/seo";

/**
 * Alphabet sans caractères ambigus (pas de O/0, I/1, L) : le code est lu à voix haute
 * au téléphone ou recopié à la main sans risque d'erreur.
 */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Code lisible du type « K7M2-9QXF ». */
export function genererCodeBillet(): string {
  let brut = "";
  for (let i = 0; i < 8; i += 1) brut += ALPHABET[randomInt(ALPHABET.length)];
  return `${brut.slice(0, 4)}-${brut.slice(4)}`;
}

/** Code unique en base (collision quasi impossible, mais on vérifie). */
export async function codeBilletUnique(): Promise<string> {
  for (let essai = 0; essai < 10; essai += 1) {
    const code = genererCodeBillet();
    const existe = await prisma.inscriptionPubliqueEvenement.findUnique({
      where: { code },
      select: { id: true },
    });
    if (!existe) return code;
  }
  throw new Error("Impossible de générer un code de billet unique.");
}

/** Adresse publique du billet (c'est elle qu'encode le code QR). */
export function urlBillet(evenementId: string, code: string): string {
  return `${urlSite()}/evenements/${evenementId}/billet/${encodeURIComponent(code)}`;
}

/** Image PNG du code QR, en data URL, affichable directement dans la page. */
export function genererQrDataUrl(texte: string): Promise<string> {
  return QRCode.toDataURL(texte, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 520,
    color: { dark: "#1c1917", light: "#ffffff" },
  });
}

export const LIBELLES_STATUT_BILLET: Record<StatutInscriptionPublique, string> = {
  EN_ATTENTE: "En attente de paiement",
  PAYEE: "Payée",
  ANNULEE: "Annulée",
};

/** Texte par défaut des instructions de paiement pour les événements. */
export const INSTRUCTIONS_PAIEMENT_EVENEMENT_DEFAUT =
  "Pour confirmer votre place, envoyez le montant par virement Interac à contact@laura-ca.com en indiquant le code de votre billet dans le message. Votre billet avec code QR vous sera transmis dès réception du paiement.";
