// Règles des cotisations annuelles (Convention d'adhésion : année civile, délai de grâce de 30 jours).

import type { CategorieCotisation, ModePaiement, Prisma, StatutCotisation } from "@/generated/prisma/client";
import { CATEGORIES_COTISATION } from "@/lib/adhesion";
import { lireParametre } from "@/lib/parametres";
import { prisma } from "@/lib/prisma";

export const LIBELLES_STATUT_COTISATION: Record<StatutCotisation, string> = {
  PAYEE: "Payée",
  EN_ATTENTE: "En attente",
  EN_RETARD: "En retard",
};

export const COULEURS_STATUT_COTISATION: Record<StatutCotisation, "vert" | "or" | "rouge"> = {
  PAYEE: "vert",
  EN_ATTENTE: "or",
  EN_RETARD: "rouge",
};

export const LIBELLES_MODE_PAIEMENT: Record<ModePaiement, string> = {
  INTERAC: "Virement Interac",
  VIREMENT: "Virement bancaire",
  COMPTANT: "Comptant",
  CHEQUE: "Chèque",
  AUTRE: "Autre",
};

export const MODES_PAIEMENT = Object.keys(LIBELLES_MODE_PAIEMENT) as ModePaiement[];

/** Montants annuels en vigueur, par catégorie (paramétrables, valeurs de la Convention par défaut). */
export async function montantsParCategorie(): Promise<Record<CategorieCotisation, number>> {
  const [individuel, entrepreneur, partenaire] = await Promise.all([
    lireParametre("montantIndividuel"),
    lireParametre("montantEntrepreneur"),
    lireParametre("montantPartenaire"),
  ]);
  const nombre = (v: string, defaut: number) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : defaut);
  return {
    INDIVIDUEL: nombre(individuel, CATEGORIES_COTISATION.INDIVIDUEL.montantDefaut),
    ENTREPRENEUR: nombre(entrepreneur, CATEGORIES_COTISATION.ENTREPRENEUR.montantDefaut),
    PARTENAIRE: nombre(partenaire, CATEGORIES_COTISATION.PARTENAIRE.montantDefaut),
  };
}

export async function delaiGraceJours(): Promise<number> {
  const v = Number(await lireParametre("delaiGraceJours"));
  return Number.isInteger(v) && v >= 0 && v <= 365 ? v : 30;
}

/** 1er janvier (heure du Québec) de l'année : échéance des renouvellements. */
export function premierJanvier(annee: number): Date {
  return new Date(Date.UTC(annee, 0, 1, 5, 0, 0));
}

/**
 * Passe « En retard » les cotisations en attente dont l'échéance est dépassée du délai de grâce.
 * Appelé à l'affichage des pages concernées (pas besoin de tâche planifiée).
 */
export async function marquerRetards(): Promise<number> {
  // Les cotisations antérieures au lot C n'ont pas d'échéance : 1er janvier de leur année.
  await prisma.$executeRaw`UPDATE "Cotisation" SET "echeance" = make_timestamptz("annee", 1, 1, 0, 0, 0, 'America/Toronto') WHERE "echeance" IS NULL`;
  const limite = new Date(Date.now() - (await delaiGraceJours()) * 24 * 60 * 60 * 1000);
  const { count } = await prisma.cotisation.updateMany({
    where: { statut: "EN_ATTENTE", echeance: { lt: limite } },
    data: { statut: "EN_RETARD" },
  });
  return count;
}

/** Attribue le prochain numéro de reçu de l'année (AURA-2026-0001…). */
export async function prochainNumeroRecu(tx: Prisma.TransactionClient, annee: number): Promise<string> {
  const prefixe = `AURA-${annee}-`;
  const dernier = await tx.cotisation.findFirst({
    where: { numeroRecu: { startsWith: prefixe } },
    orderBy: { numeroRecu: "desc" },
    select: { numeroRecu: true },
  });
  const suivant = dernier?.numeroRecu ? Number(dernier.numeroRecu.slice(prefixe.length)) + 1 : 1;
  return `${prefixe}${String(suivant).padStart(4, "0")}`;
}

/** Montant formaté à la québécoise : « 1 234,50 $ ». */
export function formaterMontant(montant: number | string | { toString(): string }): string {
  const n = Number(montant.toString());
  const [entier, decimales] = n.toFixed(2).split(".");
  return `${entier.replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${decimales} $`;
}
