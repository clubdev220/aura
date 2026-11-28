// Accueil le jour de l'événement : lecture des codes QR, validation des entrées, paiement à la porte.
// Un billet n'entre qu'une fois : la validation est une mise à jour conditionnelle, sûre même
// quand plusieurs téléphones scannent en même temps.

import { revalidatePath } from "next/cache";
import type { Session } from "next-auth";
import { formaterHeure } from "@/lib/dates";
import { formaterMontant } from "@/lib/evenements";
import { personnesDe } from "@/lib/inscriptions";
import { journaliser } from "@/lib/journal";
import { prisma } from "@/lib/prisma";

const MOTIF_CODE = /([0-9A-Z]{4}-[0-9A-Z]{4})/;

/** Extrait le code d'un billet depuis le contenu d'un QR (adresse du billet) ou une saisie manuelle. */
export function extraireCode(contenu: string): string | null {
  const brut = contenu.trim();
  if (!brut || brut.length > 500) return null;
  let candidat = brut;
  try {
    const url = new URL(brut);
    candidat = decodeURIComponent(url.pathname.split("/billet/")[1] ?? "");
  } catch {
    // Pas une adresse : saisie manuelle du code.
  }
  return MOTIF_CODE.exec(candidat.toUpperCase())?.[1] ?? null;
}

export type ResultatEntree = {
  /** ok = entrée validée ; paiement = à encaisser ; refus = entrée refusée ; inconnu = aucun billet. */
  etat: "ok" | "paiement" | "refus" | "inconnu";
  message: string;
  inscriptionId?: string;
  nom?: string;
  detail?: string;
  montant?: string;
};

const selection = {
  id: true,
  prenom: true,
  nom: true,
  code: true,
  statut: true,
  montantTotal: true,
  utiliseeLe: true,
  evenementId: true,
  placesHorsFormule: true,
  tarif: true,
  valideePar: { select: { email: true, membre: { select: { prenom: true, nom: true } } } },
  evenement: { select: { titre: true } },
  lignes: { select: { quantite: true, personnes: true, formule: { select: { libelle: true } } } },
} as const;

type Inscription = NonNullable<Awaited<ReturnType<typeof chargerParCode>>>;

function chargerParCode(code: string) {
  return prisma.inscriptionPubliqueEvenement.findUnique({ where: { code }, select: selection });
}

function resume(i: Inscription): string {
  const formules = i.lignes.map((l) => `${l.quantite} × ${l.formule.libelle}`);
  if (i.placesHorsFormule > 0) formules.push("Participation membre");
  const personnes = personnesDe(i);
  return `${formules.join(" · ")} — ${personnes} personne${personnes > 1 ? "s" : ""}`;
}

const nomDe = (u: { email: string; membre: { prenom: string; nom: string } | null } | null) =>
  u ? (u.membre ? `${u.membre.prenom} ${u.membre.nom}` : u.email) : "l'équipe";

function revalider(i: { evenementId: string; code: string }) {
  revalidatePath(`/membres/administration/inscriptions/${i.evenementId}`);
  revalidatePath(`/membres/administration/inscriptions/${i.evenementId}/accueil`);
  revalidatePath(`/evenements/${i.evenementId}/billet/${i.code}`);
}

/** Valide l'entrée d'un billet déjà identifié. */
async function valider(session: Session, i: Inscription): Promise<ResultatEntree> {
  const base = { inscriptionId: i.id, nom: `${i.prenom} ${i.nom}`, detail: resume(i) };
  if (i.statut === "ANNULEE") return { ...base, etat: "refus", message: "Billet annulé : entrée refusée." };
  if (i.utiliseeLe) {
    return { ...base, etat: "refus", message: `Déjà entré à ${formaterHeure(i.utiliseeLe)} (validé par ${nomDe(i.valideePar)}).` };
  }
  if (i.statut !== "PAYEE") {
    return { ...base, etat: "paiement", message: "Paiement non reçu.", montant: formaterMontant(i.montantTotal) };
  }
  const { count } = await prisma.inscriptionPubliqueEvenement.updateMany({
    where: { id: i.id, statut: "PAYEE", utiliseeLe: null },
    data: { utiliseeLe: new Date(), valideeParId: session.user.id },
  });
  if (count === 0) return { ...base, etat: "refus", message: "Ce billet vient d'être validé sur un autre appareil." };
  await journaliser(session, "evenement.billet.utilise", { type: "inscription-evenement", id: i.id, libelle: `${base.nom} — ${i.evenement.titre}` }, { code: i.code });
  revalider(i);
  return { ...base, etat: "ok", message: "Entrée validée." };
}

/** Scan d'un QR ou saisie d'un code : vérifie que le billet appartient à l'événement puis valide l'entrée. */
export async function scannerBillet(session: Session, evenementId: string, contenu: string): Promise<ResultatEntree> {
  const code = extraireCode(contenu);
  if (!code) return { etat: "inconnu", message: "Code QR non reconnu : ce n'est pas un billet de L'AURA." };
  const i = await chargerParCode(code);
  if (!i) return { etat: "inconnu", message: `Aucun billet ne porte le code ${code}.` };
  if (i.evenementId !== evenementId) {
    return { etat: "refus", nom: `${i.prenom} ${i.nom}`, message: `Billet d'un autre événement : « ${i.evenement.titre} ».` };
  }
  return valider(session, i);
}

/** Validation depuis la liste ou la page du billet (sans scan). */
export async function validerEntreeParId(session: Session, inscriptionId: string): Promise<ResultatEntree> {
  const i = await prisma.inscriptionPubliqueEvenement.findUnique({ where: { id: inscriptionId }, select: selection });
  if (!i) return { etat: "inconnu", message: "Billet introuvable." };
  return valider(session, i);
}

export const MODES_PORTE = { COMPTANT: "Comptant", INTERAC: "Virement Interac", AUTRE: "Autre" } as const;
export type ModePorte = keyof typeof MODES_PORTE;

/** Paiement reçu à l'entrée : le billet est marqué payé, puis l'entrée est validée dans la foulée. */
export async function encaisserALaPorte(session: Session, inscriptionId: string, mode: ModePorte): Promise<ResultatEntree> {
  const i = await prisma.inscriptionPubliqueEvenement.findUnique({ where: { id: inscriptionId }, select: selection });
  if (!i) return { etat: "inconnu", message: "Billet introuvable." };
  if (i.statut === "ANNULEE") return { etat: "refus", nom: `${i.prenom} ${i.nom}`, message: "Billet annulé : réinscrivez la personne si besoin." };
  if (i.statut === "EN_ATTENTE") {
    const maintenant = new Date();
    const { count } = await prisma.inscriptionPubliqueEvenement.updateMany({
      where: { id: i.id, statut: "EN_ATTENTE" },
      data: { statut: "PAYEE", payeeLe: maintenant, notePaiement: `Encaissé à l'entrée (${MODES_PORTE[mode]})` },
    });
    if (count > 0) {
      await journaliser(
        session,
        "evenement.paiement.porte",
        { type: "inscription-evenement", id: i.id, libelle: `${i.prenom} ${i.nom} — ${i.evenement.titre}` },
        { code: i.code, montant: Number(i.montantTotal), mode: MODES_PORTE[mode] },
      );
    }
  }
  const apres = await prisma.inscriptionPubliqueEvenement.findUnique({ where: { id: i.id }, select: selection });
  return apres ? valider(session, apres) : { etat: "inconnu", message: "Billet introuvable." };
}

/** État de l'accueil : compteurs et listes des présents et des personnes attendues. */
export async function etatAccueil(evenementId: string) {
  const inscriptions = await prisma.inscriptionPubliqueEvenement.findMany({
    where: { evenementId, statut: { not: "ANNULEE" } },
    orderBy: [{ nom: "asc" }, { prenom: "asc" }],
    select: selection,
  });
  const ligne = (i: Inscription) => ({
    id: i.id,
    nom: `${i.prenom} ${i.nom}`,
    code: i.code,
    detail: resume(i),
    personnes: personnesDe(i),
    paye: i.statut === "PAYEE",
    montant: formaterMontant(i.montantTotal),
    arrivee: i.utiliseeLe ? formaterHeure(i.utiliseeLe) : null,
    arriveeTri: i.utiliseeLe?.getTime() ?? 0,
    valideePar: i.utiliseeLe ? nomDe(i.valideePar) : null,
  });
  const lignes = inscriptions.map(ligne);
  const presents = lignes.filter((l) => l.arrivee).sort((a, b) => b.arriveeTri - a.arriveeTri);
  const attendus = lignes.filter((l) => !l.arrivee);
  return {
    presents,
    attendus,
    personnesPresentes: presents.reduce((n, l) => n + l.personnes, 0),
    personnesAttendues: lignes.reduce((n, l) => n + l.personnes, 0),
    aEncaisser: attendus.filter((l) => !l.paye).length,
  };
}

export type EtatAccueil = Awaited<ReturnType<typeof etatAccueil>>;
