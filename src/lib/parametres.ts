// Paramètres de l'association modifiables depuis l'administration (stockés en base).

import { CATEGORIES_COTISATION, INSTRUCTIONS_PAIEMENT_DEFAUT } from "@/lib/adhesion";
import { INSTRUCTIONS_PAIEMENT_EVENEMENT_DEFAUT } from "@/lib/billets";
import { prisma } from "@/lib/prisma";

export const PARAMETRES = {
  instructionsPaiement: { cle: "adhesion.instructionsPaiement", defaut: INSTRUCTIONS_PAIEMENT_DEFAUT },
  instructionsPaiementEvenement: { cle: "evenement.instructionsPaiement", defaut: INSTRUCTIONS_PAIEMENT_EVENEMENT_DEFAUT },
  montantIndividuel: { cle: "cotisation.montant.INDIVIDUEL", defaut: String(CATEGORIES_COTISATION.INDIVIDUEL.montantDefaut) },
  montantEntrepreneur: { cle: "cotisation.montant.ENTREPRENEUR", defaut: String(CATEGORIES_COTISATION.ENTREPRENEUR.montantDefaut) },
  montantPartenaire: { cle: "cotisation.montant.PARTENAIRE", defaut: String(CATEGORIES_COTISATION.PARTENAIRE.montantDefaut) },
  delaiGraceJours: { cle: "cotisation.delaiGraceJours", defaut: "30" },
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
