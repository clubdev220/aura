// Paramètres de l'association modifiables depuis l'administration (stockés en base).

import { INSTRUCTIONS_PAIEMENT_DEFAUT } from "@/lib/adhesion";
import { prisma } from "@/lib/prisma";

export const PARAMETRES = {
  instructionsPaiement: { cle: "adhesion.instructionsPaiement", defaut: INSTRUCTIONS_PAIEMENT_DEFAUT },
} as const;

export type NomParametre = keyof typeof PARAMETRES;

export async function lireParametre(nom: NomParametre): Promise<string> {
  const { cle, defaut } = PARAMETRES[nom];
  const ligne = await prisma.parametre.findUnique({ where: { cle } });
  return ligne?.valeur ?? defaut;
}

export async function ecrireParametre(nom: NomParametre, valeur: string): Promise<void> {
  const { cle } = PARAMETRES[nom];
  await prisma.parametre.upsert({ where: { cle }, create: { cle, valeur }, update: { valeur } });
}
