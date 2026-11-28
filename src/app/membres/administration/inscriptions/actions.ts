"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigerPermission } from "@/lib/autorisation";
import { urlBillet } from "@/lib/billets";
import type { EtatFormulaire } from "@/lib/contenu";
import { LIBELLES_TARIF } from "@/lib/evenements";
import { enregistrerInscription, tarifDuMembre } from "@/lib/inscriptions";
import { journaliser } from "@/lib/journal";
import { notifierBilletPret, notifierInscriptionAnnulee } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

// Suivi des inscriptions aux événements : trésorerie, communication et administration.

const schemaId = z.string().trim().min(1).max(50);

function revaliderInscriptions(evenementId: string, code?: string) {
  revalidatePath("/membres/administration/inscriptions");
  revalidatePath(`/membres/administration/inscriptions/${evenementId}`);
  revalidatePath(`/membres/administration/evenements/${evenementId}`);
  revalidatePath(`/evenements/${evenementId}`);
  revalidatePath("/membres/evenements");
  if (code) revalidatePath(`/evenements/${evenementId}/billet/${code}`);
}

const selectionInscription = {
  id: true,
  prenom: true,
  nom: true,
  courriel: true,
  code: true,
  statut: true,
  montantTotal: true,
  evenementId: true,
  evenement: { select: { id: true, titre: true, dateDebut: true, dateFin: true, lieu: true } },
} as const;

export async function marquerInscriptionPayeeAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.inscriptions");
  const id = schemaId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Inscription introuvable." };
  const note = String(formData.get("note") ?? "").trim().slice(0, 300) || null;

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({ where: { id: id.data }, select: selectionInscription });
  if (!inscription) return { erreur: "Inscription introuvable." };
  if (inscription.statut === "ANNULEE") return { erreur: "Cette inscription est annulée : impossible de confirmer le paiement." };
  if (inscription.statut === "PAYEE") return { succes: "Le paiement de cette inscription est déjà confirmé." };

  const maintenant = new Date();
  // Mise à jour conditionnelle : si deux personnes valident en même temps, une seule envoie le billet.
  const { count } = await prisma.inscriptionPubliqueEvenement.updateMany({
    where: { id: inscription.id, statut: "EN_ATTENTE" },
    data: { statut: "PAYEE", payeeLe: maintenant, billetEnvoyeLe: maintenant, notePaiement: note },
  });
  if (count === 0) return { succes: "Ce paiement vient d'être confirmé par quelqu'un d'autre." };

  await journaliser(
    session,
    "evenement.inscription.payee",
    { type: "inscription-evenement", id: inscription.id, libelle: `${inscription.prenom} ${inscription.nom} — ${inscription.evenement.titre}` },
    { code: inscription.code, montant: Number(inscription.montantTotal), note },
  );
  notifierBilletPret({
    prenom: inscription.prenom,
    courriel: inscription.courriel,
    evenement: inscription.evenement,
    code: inscription.code,
    urlBillet: urlBillet(inscription.evenementId, inscription.code),
  });
  revaliderInscriptions(inscription.evenementId, inscription.code);
  return { succes: `Paiement confirmé. Le billet QR a été envoyé à ${inscription.courriel}.` };
}

export async function renvoyerBilletAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.inscriptions");
  const id = schemaId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Inscription introuvable." };

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({ where: { id: id.data }, select: selectionInscription });
  if (!inscription) return { erreur: "Inscription introuvable." };
  if (inscription.statut !== "PAYEE") return { erreur: "Le billet n'est envoyé qu'une fois le paiement confirmé." };

  await prisma.inscriptionPubliqueEvenement.update({ where: { id: inscription.id }, data: { billetEnvoyeLe: new Date() } });
  await journaliser(
    session,
    "evenement.billet.renvoye",
    { type: "inscription-evenement", id: inscription.id, libelle: `${inscription.prenom} ${inscription.nom} — ${inscription.evenement.titre}` },
    { code: inscription.code },
  );
  notifierBilletPret({
    prenom: inscription.prenom,
    courriel: inscription.courriel,
    evenement: inscription.evenement,
    code: inscription.code,
    urlBillet: urlBillet(inscription.evenementId, inscription.code),
    gratuit: Number(inscription.montantTotal) === 0,
  });
  revaliderInscriptions(inscription.evenementId, inscription.code);
  return { succes: `Billet renvoyé à ${inscription.courriel}.` };
}

export async function annulerInscriptionAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.inscriptions");
  const id = schemaId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Inscription introuvable." };
  const motif = String(formData.get("motif") ?? "").trim().slice(0, 500) || null;

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({ where: { id: id.data }, select: selectionInscription });
  if (!inscription) return { erreur: "Inscription introuvable." };
  if (inscription.statut === "ANNULEE") return { succes: "Cette inscription est déjà annulée." };

  await prisma.inscriptionPubliqueEvenement.update({ where: { id: inscription.id }, data: { statut: "ANNULEE", annuleeLe: new Date() } });
  await journaliser(
    session,
    "evenement.inscription.annulee",
    { type: "inscription-evenement", id: inscription.id, libelle: `${inscription.prenom} ${inscription.nom} — ${inscription.evenement.titre}` },
    { code: inscription.code, motif },
  );
  notifierInscriptionAnnulee({ prenom: inscription.prenom, courriel: inscription.courriel, evenement: inscription.evenement, motif });
  revaliderInscriptions(inscription.evenementId, inscription.code);
  return { succes: "L'inscription est annulée. La personne a été prévenue par courriel." };
}

const surUneLigne = (v: string) => v.replace(/\s+/g, " ").trim();

const schemaAjout = z.object({
  evenementId: schemaId,
  membreId: z.string().trim().max(50),
  prenom: z.string().transform(surUneLigne).pipe(z.string().max(100, "Prénom trop long.")),
  nom: z.string().transform(surUneLigne).pipe(z.string().max(100, "Nom trop long.")),
  courriel: z.string().trim().max(254, "Courriel trop long."),
  telephone: z.string().transform(surUneLigne).pipe(z.string().max(30, "Téléphone trop long.")),
  message: z.string().trim().max(1000, "Note trop longue."),
  dejaPaye: z.boolean(),
  ignorerCapacite: z.boolean(),
});

/**
 * Inscription saisie par l'équipe (téléphone, sur place) : membre choisi dans la liste (tarif automatique)
 * ou personne du public. Si le paiement est déjà reçu, le billet part aussitôt.
 */
export async function ajouterInscriptionAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.inscriptions");
  const r = schemaAjout.safeParse({
    evenementId: formData.get("evenementId") ?? "",
    membreId: formData.get("membreId") ?? "",
    prenom: formData.get("prenom") ?? "",
    nom: formData.get("nom") ?? "",
    courriel: formData.get("courriel") ?? "",
    telephone: formData.get("telephone") ?? "",
    message: formData.get("message") ?? "",
    dejaPaye: formData.get("dejaPaye") === "oui",
    ignorerCapacite: formData.get("ignorerCapacite") === "oui",
  });
  if (!r.success) return { erreur: r.error.issues[0]?.message ?? "Données invalides." };
  const d = r.data;

  const evenement = await prisma.evenement.findUnique({
    where: { id: d.evenementId },
    include: { formules: { where: { actif: true }, orderBy: { ordre: "asc" } } },
  });
  if (!evenement) return { erreur: "Événement introuvable." };
  if (evenement.formules.length === 0) return { erreur: "Cet événement n'a aucune formule active : ajoutez-en une dans l'événement." };

  let identite: { prenom: string; nom: string; courriel: string; telephone: string | null; message: string | null };
  let membreId: string | null = null;
  let tarif: "PUBLIC" | "MEMBRE" | "CONSEIL" = "PUBLIC";
  if (d.membreId) {
    const membre = await prisma.membre.findUnique({
      where: { id: d.membreId },
      select: { id: true, prenom: true, nom: true, telephone: true, statut: true, user: { select: { email: true } } },
    });
    if (!membre || membre.statut !== "ACTIF") return { erreur: "Membre introuvable ou non actif." };
    membreId = membre.id;
    tarif = evenement.modeInscription === "PUBLIC" ? "PUBLIC" : await tarifDuMembre(membre.id);
    identite = {
      prenom: membre.prenom,
      nom: membre.nom,
      courriel: membre.user.email,
      telephone: d.telephone || membre.telephone,
      message: d.message || null,
    };
  } else {
    if (!d.prenom || !d.nom) return { erreur: "Indiquez le prénom et le nom de la personne." };
    if (!z.email().safeParse(d.courriel).success) return { erreur: "Indiquez un courriel valide : le billet y sera envoyé." };
    identite = { prenom: d.prenom, nom: d.nom, courriel: d.courriel, telephone: d.telephone || null, message: d.message || null };
  }

  const quantites: Record<string, number> = {};
  for (const f of evenement.formules) quantites[f.id] = Number(formData.get(`quantite_${f.id}`) ?? "0");

  const resultat = await enregistrerInscription({
    evenement,
    identite,
    tarif,
    membreId,
    quantites,
    saisieManuelle: true,
    dejaPaye: d.dejaPaye,
    ignorerCapacite: d.ignorerCapacite,
  });
  if ("erreur" in resultat) return { erreur: resultat.erreur };

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({ where: { code: resultat.code }, select: { id: true } });
  await journaliser(
    session,
    "evenement.inscription.ajoutee",
    { type: "inscription-evenement", id: inscription?.id ?? null, libelle: `${identite.prenom} ${identite.nom} — ${evenement.titre}` },
    { code: resultat.code, tarif: LIBELLES_TARIF[tarif], montant: resultat.total, paye: resultat.paye },
  );
  revaliderInscriptions(evenement.id, resultat.code);
  return {
    succes: resultat.paye
      ? `Inscription ajoutée (${LIBELLES_TARIF[tarif].toLowerCase()}) : le billet a été envoyé à ${identite.courriel}.`
      : `Inscription ajoutée (${LIBELLES_TARIF[tarif].toLowerCase()}), en attente de paiement. Une confirmation a été envoyée à ${identite.courriel}.`,
  };
}
