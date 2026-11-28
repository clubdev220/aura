"use server";

import { z } from "zod";
import {
  encaisserALaPorte,
  etatAccueil,
  MODES_PORTE,
  scannerBillet,
  validerEntreeParId,
  type ModePorte,
  type ResultatEntree,
} from "@/lib/accueil";
import { MESSAGE_ACCES_REFUSE, sessionAvec } from "@/lib/autorisation";

const schemaId = z.string().trim().min(1).max(50);
const refus: ResultatEntree = { etat: "refus", message: MESSAGE_ACCES_REFUSE };

export async function scannerAction(evenementId: string, contenu: string): Promise<ResultatEntree> {
  const session = await sessionAvec("evenements.accueil");
  if (!session || !schemaId.safeParse(evenementId).success) return refus;
  return scannerBillet(session, evenementId, String(contenu).slice(0, 500));
}

export async function validerEntreeAction(inscriptionId: string): Promise<ResultatEntree> {
  const session = await sessionAvec("evenements.accueil");
  if (!session || !schemaId.safeParse(inscriptionId).success) return refus;
  return validerEntreeParId(session, inscriptionId);
}

export async function encaisserAction(inscriptionId: string, mode: string): Promise<ResultatEntree> {
  const session = await sessionAvec("evenements.accueil");
  if (!session || !schemaId.safeParse(inscriptionId).success || !(mode in MODES_PORTE)) return refus;
  return encaisserALaPorte(session, inscriptionId, mode as ModePorte);
}

export async function etatAccueilAction(evenementId: string) {
  const session = await sessionAvec("evenements.accueil");
  if (!session || !schemaId.safeParse(evenementId).success) return null;
  return etatAccueil(evenementId);
}
