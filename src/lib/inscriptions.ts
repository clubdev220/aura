// Inscriptions aux événements (membres avec compte et grand public) : tarif, places et enregistrement.
// Module serveur : utilisé par la page publique, l'espace membres et l'administration.

import type { Session } from "next-auth";
import type { FormuleEvenement, Prisma, TarifInscription } from "@/generated/prisma/client";
import { codeBilletUnique, urlBillet } from "@/lib/billets";
import { filtreMandatActif } from "@/lib/conseil";
import { LIBELLES_TARIF, prixSelonTarif } from "@/lib/evenements";
import { notifierBilletPret, notifierInscriptionPubliqueEvenement } from "@/lib/notifications";
import { lireParametre } from "@/lib/parametres";
import { prisma } from "@/lib/prisma";

/** Nombre maximal d'unités d'une même formule par inscription. */
export const MAX_PAR_FORMULE = 20;

/** Personnes couvertes par une inscription : formules réservées + participation sans formule. */
export function personnesDe(i: { lignes: { personnes: number }[]; placesHorsFormule: number }): number {
  return i.lignes.reduce((n, l) => n + l.personnes, 0) + i.placesHorsFormule;
}

/** Places occupées : personnes des inscriptions non annulées (formules et participations « Je participe »). */
export async function placesPrises(evenementId: string, tx: Prisma.TransactionClient = prisma): Promise<number> {
  const filtre = { evenementId, statut: { not: "ANNULEE" as const } };
  const [lignes, horsFormule] = await Promise.all([
    tx.ligneInscriptionPublique.aggregate({ where: { inscription: filtre }, _sum: { personnes: true } }),
    tx.inscriptionPubliqueEvenement.aggregate({ where: filtre, _sum: { placesHorsFormule: true } }),
  ]);
  return (lignes._sum.personnes ?? 0) + (horsFormule._sum.placesHorsFormule ?? 0);
}

/** Tarif d'un membre actif : gratuit s'il occupe un poste actif au conseil d'administration. */
export async function tarifDuMembre(membreId: string): Promise<TarifInscription> {
  const mandat = await prisma.roleCA.findFirst({
    where: { membreId, ...filtreMandatActif(new Date()) },
    select: { id: true },
  });
  return mandat ? "CONSEIL" : "MEMBRE";
}

export type MembreInscrit = {
  id: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  courriel: string;
  tarif: TarifInscription;
};

/** Membre actif de la session et son tarif, ou null (visiteur, compte sans fiche ou membre non actif). */
export async function membreDeSession(session: Session | null): Promise<MembreInscrit | null> {
  if (!session?.user?.id) return null;
  const membre = await prisma.membre.findUnique({
    where: { userId: session.user.id },
    select: { id: true, prenom: true, nom: true, telephone: true, statut: true, user: { select: { email: true } } },
  });
  if (!membre || membre.statut !== "ACTIF") return null;
  return {
    id: membre.id,
    prenom: membre.prenom,
    nom: membre.nom,
    telephone: membre.telephone,
    courriel: membre.user.email,
    tarif: await tarifDuMembre(membre.id),
  };
}

type EvenementInscription = {
  id: string;
  titre: string;
  dateDebut: Date;
  dateFin: Date | null;
  lieu: string | null;
  capacite: number | null;
  formules: FormuleEvenement[];
};

export type DemandeInscription = {
  evenement: EvenementInscription;
  identite: { prenom: string; nom: string; courriel: string; telephone: string | null; message: string | null };
  tarif: TarifInscription;
  membreId: string | null;
  /** Quantité demandée par identifiant de formule active. */
  quantites: Record<string, number>;
  ip?: string | null;
  /** Saisie par l'équipe (téléphone, sur place) : pas de contrôle de doublon d'avis interne. */
  saisieManuelle?: boolean;
  /** Paiement déjà reçu (saisie manuelle) : le billet part tout de suite. */
  dejaPaye?: boolean;
  /** Ignorer la capacité (saisie manuelle uniquement, décision de l'équipe). */
  ignorerCapacite?: boolean;
  /** Participation gratuite d'un membre sans formule (« Je participe ») : une place, billet immédiat. */
  participationSimple?: boolean;
};

export type LigneCalculee = { formuleId: string; libelle: string; quantite: number; personnes: number; prixUnitaire: number };

export type ResultatInscription =
  | { erreur: string }
  | { code: string; total: number; paye: boolean; lignes: LigneCalculee[]; urlBillet: string; instructions: string };

/** Calcule les lignes d'une réservation à partir des quantités demandées. */
export function calculerLignes(
  formules: FormuleEvenement[],
  quantites: Record<string, number>,
  tarif: TarifInscription,
): LigneCalculee[] | { erreur: string } {
  const lignes: LigneCalculee[] = [];
  for (const f of formules) {
    if (!f.actif) continue;
    const quantite = quantites[f.id] ?? 0;
    if (!Number.isInteger(quantite) || quantite < 0 || quantite > MAX_PAR_FORMULE) {
      return { erreur: "Une quantité saisie est invalide." };
    }
    if (quantite === 0) continue;
    lignes.push({
      formuleId: f.id,
      libelle: f.libelle,
      quantite,
      personnes: quantite * f.placesParFormule,
      prixUnitaire: prixSelonTarif(f, tarif),
    });
  }
  if (lignes.length === 0) return { erreur: "Choisissez au moins une place." };
  return lignes;
}

/**
 * Enregistre une inscription : contrôle des places et des doublons, code de billet,
 * puis courriel (billet immédiat si rien à payer, sinon confirmation + avis à la trésorerie).
 */
export async function enregistrerInscription(d: DemandeInscription): Promise<ResultatInscription> {
  const { evenement, identite, tarif } = d;
  const lignes = d.participationSimple ? [] : calculerLignes(evenement.formules, d.quantites, tarif);
  if ("erreur" in lignes) return lignes;

  const placesHorsFormule = d.participationSimple ? 1 : 0;
  const personnes = lignes.reduce((n, l) => n + l.personnes, 0) + placesHorsFormule;
  if (evenement.capacite && !d.ignorerCapacite) {
    const restantes = evenement.capacite - (await placesPrises(evenement.id));
    if (personnes > restantes) {
      return {
        erreur: restantes <= 0 ? "L’événement est complet." : `Il ne reste que ${restantes} place(s) disponible(s) pour cet événement.`,
      };
    }
  }

  const courriel = identite.courriel.trim().toLowerCase();
  const existante = await prisma.inscriptionPubliqueEvenement.findFirst({
    where: { evenementId: evenement.id, courriel: { equals: courriel, mode: "insensitive" } },
    select: { id: true, statut: true },
  });
  if (existante && existante.statut !== "ANNULEE") {
    return {
      erreur: d.saisieManuelle
        ? "Une inscription existe déjà avec ce courriel pour cet événement."
        : "Une inscription existe déjà avec ce courriel. Écrivez-nous à contact@laura-ca.com pour la modifier ou l’annuler.",
    };
  }

  const total = lignes.reduce((n, l) => n + l.prixUnitaire * l.quantite, 0);
  const paye = total === 0 || Boolean(d.dejaPaye);
  const code = await codeBilletUnique();
  const maintenant = new Date();

  await prisma.$transaction(async (tx) => {
    // Une inscription annulée n'empêche pas de se réinscrire : l'ancienne est remplacée.
    if (existante) await tx.inscriptionPubliqueEvenement.delete({ where: { id: existante.id } });
    await tx.inscriptionPubliqueEvenement.create({
      data: {
        evenementId: evenement.id,
        prenom: identite.prenom,
        nom: identite.nom,
        courriel,
        telephone: identite.telephone,
        message: identite.message,
        consentementDonnees: true,
        ip: d.ip ?? null,
        code,
        montantTotal: total,
        statut: paye ? "PAYEE" : "EN_ATTENTE",
        payeeLe: paye ? maintenant : null,
        billetEnvoyeLe: paye ? maintenant : null,
        membreId: d.membreId,
        tarif,
        saisieManuelle: Boolean(d.saisieManuelle),
        placesHorsFormule,
        lignes: {
          create: lignes.map((l) => ({
            formuleId: l.formuleId,
            quantite: l.quantite,
            personnes: l.personnes,
            prixUnitaire: l.prixUnitaire,
          })),
        },
      },
    });
  });

  const lien = urlBillet(evenement.id, code);
  const evenementCourriel = {
    id: evenement.id,
    titre: evenement.titre,
    dateDebut: evenement.dateDebut,
    dateFin: evenement.dateFin,
    lieu: evenement.lieu,
  };
  const instructions = paye ? "" : await lireParametre("instructionsPaiementEvenement");

  if (paye) {
    notifierBilletPret({ prenom: identite.prenom, courriel, evenement: evenementCourriel, code, urlBillet: lien, gratuit: total === 0 });
  } else {
    notifierInscriptionPubliqueEvenement({
      prenom: identite.prenom,
      nom: identite.nom,
      courriel,
      telephone: identite.telephone,
      message: identite.message,
      evenement: evenementCourriel,
      lignes,
      total,
      code,
      instructions,
      urlBillet: lien,
      tarif: LIBELLES_TARIF[tarif],
      saisieManuelle: d.saisieManuelle,
    });
  }

  return { code, total, paye, lignes, urlBillet: lien, instructions };
}
