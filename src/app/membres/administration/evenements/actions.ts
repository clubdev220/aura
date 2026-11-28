"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerPermission } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { PLAN_NB_ANNEES, type EtatFormulaire } from "@/lib/contenu";
import { analyserDateHeure } from "@/lib/dates";
import { analyserFormules, ouvertAuPublic, type FormuleSaisie } from "@/lib/evenements";
import type { ModeInscription, Prisma } from "@/generated/prisma/client";
import { Prisma as PrismaErreurs } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { notifierAnnonce, notifierEvenementAnnule, notifierEvenementModifie } from "@/lib/notifications";

const schemaEvenement = z
  .object({
    titre: z.string().trim().min(3, "Le titre doit contenir au moins 3 caractères.").max(200, "Titre trop long (200 caractères max)."),
    description: z.string().trim().min(1, "La description est requise.").max(20000, "Description trop longue."),
    dateDebut: z
      .string()
      .transform((v) => analyserDateHeure(v))
      .refine((d): d is Date => d !== null, "Date de début invalide."),
    dateFin: z
      .string()
      .transform((v) => (v ? analyserDateHeure(v) : null))
      .refine((d) => d === null || !Number.isNaN(d.getTime()), "Date de fin invalide."),
    dateFinSaisie: z.string(),
    lieu: z.string().trim().max(200, "Lieu trop long (200 caractères max)."),
    image: z
      .string()
      .trim()
      .max(500, "Le chemin de l'image est trop long.")
      .refine(
        (v) => v === "" || (v.startsWith("/") && !v.startsWith("//")),
        "Indiquez un chemin commençant par / (ex. /images/evenements/mon-image.jpg).",
      ),
    imageCarte: z
      .string()
      .trim()
      .max(500, "Le chemin de l'image est trop long.")
      .refine(
        (v) => v === "" || (v.startsWith("/") && !v.startsWith("//")),
        "Indiquez un chemin commençant par / (ex. /images/evenements/mon-image.jpg).",
      ),
    anneePlan: z
      .string()
      .transform((v) => (v ? Number(v) : null))
      .refine(
        (n) => n === null || (Number.isInteger(n) && n >= 1 && n <= PLAN_NB_ANNEES),
        `L'année du plan doit être comprise entre 1 et ${PLAN_NB_ANNEES}.`,
      ),
    visibilite: z.enum(["PUBLIC", "MEMBRES", "ADMIN"], { error: "Visibilité invalide." }),
    modeInscription: z.enum(["AUCUNE", "MEMBRES", "MEMBRES_ET_PUBLIC", "PUBLIC"], { error: "Mode d'inscription invalide." }),
    capacite: z
      .string()
      .transform((v) => (v.trim() === "" ? null : Number(v)))
      .refine(
        (n) => n === null || (Number.isInteger(n) && n >= 1 && n <= 100000),
        "La capacité doit être un nombre entier positif (ou vide pour aucune limite).",
      ),
    dateLimiteInscription: z
      .string()
      .transform((v) => (v ? analyserDateHeure(v) : null))
      .refine((d) => d === null || !Number.isNaN(d.getTime()), "Date limite d'inscription invalide."),
    formules: z.string().max(20000, "La liste des formules est trop longue."),
  })
  .refine((d) => !d.dateFinSaisie || d.dateFin !== null, { message: "Date de fin invalide.", path: ["dateFin"] })
  .refine((d) => !d.dateFin || d.dateFin >= d.dateDebut, {
    message: "La date de fin doit être postérieure à la date de début.",
    path: ["dateFin"],
  })
  .refine((d) => !d.dateLimiteInscription || d.dateLimiteInscription <= d.dateDebut, {
    message: "La date limite d'inscription doit être antérieure au début de l'événement.",
    path: ["dateLimiteInscription"],
  })
  .refine((d) => !ouvertAuPublic(d.modeInscription) || d.visibilite === "PUBLIC", {
    message: "Pour ouvrir les inscriptions au grand public, la visibilité de l'événement doit être « Public ».",
    path: ["modeInscription"],
  });

const schemaId = z.string().trim().min(1).max(50);

function lireFormulaire(formData: FormData) {
  const dateFin = String(formData.get("dateFin") ?? "");
  const resultat = schemaEvenement.safeParse({
    titre: formData.get("titre") ?? "",
    description: formData.get("description") ?? "",
    dateDebut: String(formData.get("dateDebut") ?? ""),
    dateFin,
    dateFinSaisie: dateFin,
    lieu: formData.get("lieu") ?? "",
    image: formData.get("image") ?? "",
    imageCarte: formData.get("imageCarte") ?? "",
    anneePlan: String(formData.get("anneePlan") ?? ""),
    visibilite: formData.get("visibilite"),
    modeInscription: formData.get("modeInscription") ?? "MEMBRES",
    capacite: String(formData.get("capacite") ?? ""),
    dateLimiteInscription: String(formData.get("dateLimiteInscription") ?? ""),
    formules: String(formData.get("formules") ?? ""),
  });
  if (!resultat.success) return { erreur: resultat.error.issues[0].message } as const;

  const d = resultat.data;
  const formules = analyserFormules(d.formules);
  if (formules.erreur) return { erreur: formules.erreur } as const;
  if (ouvertAuPublic(d.modeInscription) && !formules.formules.some((f) => f.actif)) {
    return { erreur: "Ajoutez au moins une formule active pour ouvrir les inscriptions au grand public." } as const;
  }

  return { data: { ...d, formules: formules.formules } } as const;
}

/** Champs d'inscription communs à la création et à la modification. */
function champsInscription(mode: ModeInscription) {
  // inscriptionPublique est conservé pour compatibilité (cartes et anciens écrans).
  return { modeInscription: mode, inscriptionPublique: ouvertAuPublic(mode) };
}

const donneesFormule = (f: FormuleSaisie, ordre: number) => ({
  libelle: f.libelle,
  prix: f.prix,
  prixMembre: f.prixMembre,
  placesParFormule: f.placesParFormule,
  ordre,
  actif: f.actif,
});

/**
 * Enregistre les formules de l'éditeur : mise à jour des existantes, création des nouvelles.
 * Une formule retirée est supprimée, sauf si elle a déjà été réservée : elle est alors désactivée.
 */
async function enregistrerFormules(tx: Prisma.TransactionClient, evenementId: string, formules: FormuleSaisie[]) {
  const existantes = await tx.formuleEvenement.findMany({
    where: { evenementId },
    select: { id: true, _count: { select: { lignes: true } } },
  });
  const idsConserves = new Set(formules.map((f) => f.id).filter(Boolean));
  for (const e of existantes) {
    if (idsConserves.has(e.id)) continue;
    if (e._count.lignes > 0) await tx.formuleEvenement.update({ where: { id: e.id }, data: { actif: false } });
    else await tx.formuleEvenement.delete({ where: { id: e.id } });
  }
  // Libellés provisoires : évite un conflit d'unicité quand deux formules échangent leur nom.
  for (const e of existantes.filter((e) => idsConserves.has(e.id))) {
    await tx.formuleEvenement.update({ where: { id: e.id }, data: { libelle: `__${e.id}` } });
  }
  const ids = new Set(existantes.map((e) => e.id));
  for (const [i, f] of formules.entries()) {
    if (f.id && ids.has(f.id)) await tx.formuleEvenement.update({ where: { id: f.id }, data: donneesFormule(f, i) });
    else await tx.formuleEvenement.create({ data: { evenementId, ...donneesFormule(f, i) } });
  }
}

const MESSAGE_LIBELLE_PRIS =
  "Une formule désactivée porte déjà ce libellé : réactivez-la plutôt que d'en créer une nouvelle, ou choisissez un autre libellé.";

function revaliderEvenements() {
  revalidatePath("/evenements");
  revalidatePath("/evenements/[id]", "page");
  revalidatePath("/membres");
  revalidatePath("/membres/evenements");
  revalidatePath("/membres/administration/evenements");
  revalidatePath("/membres/administration/evenements/[id]", "page");
}

export async function creerEvenementAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.gerer");
  const resultat = lireFormulaire(formData);
  if ("erreur" in resultat) return { erreur: resultat.erreur };
  const d = resultat.data;

  const evenement = await prisma.evenement.create({
    data: {
      titre: d.titre,
      description: d.description,
      dateDebut: d.dateDebut,
      dateFin: d.dateFin,
      lieu: d.lieu || null,
      image: d.image || null,
      imageCarte: d.imageCarte || null,
      anneePlan: d.anneePlan,
      visibilite: d.visibilite,
      ...champsInscription(d.modeInscription),
      capacite: d.capacite,
      dateLimiteInscription: d.dateLimiteInscription,
      formules: { create: d.formules.map((f, i) => donneesFormule(f, i)) },
    },
  });

  await journaliser(session, "evenement.cree", { type: "evenement", id: evenement.id, libelle: d.titre });
  if (formData.get("notifier") === "oui" && d.visibilite !== "ADMIN" && d.dateDebut > new Date()) {
    notifierAnnonce("evenements", {
      titre: d.titre,
      resume: `${d.description.slice(0, 280)}${d.description.length > 280 ? "…" : ""}`,
      chemin: d.visibilite === "PUBLIC" ? "/evenements" : "/membres/evenements",
    });
  }
  revaliderEvenements();
  redirect("/membres/administration/evenements?message=evenement-cree");
}

export async function modifierEvenementAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.gerer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Événement introuvable." };
  const resultat = lireFormulaire(formData);
  if ("erreur" in resultat) return { erreur: resultat.erreur };
  const d = resultat.data;

  const existant = await prisma.evenement.findUnique({
    where: { id: id.data },
    select: {
      id: true,
      titre: true,
      dateDebut: true,
      dateFin: true,
      lieu: true,
      inscriptions: { select: { membre: { select: { prenom: true, user: { select: { email: true } } } } } },
    },
  });
  if (!existant) return { erreur: "Événement introuvable." };

  try {
  await prisma.$transaction(async (tx) => {
    await tx.evenement.update({
      where: { id: existant.id },
      data: {
        titre: d.titre,
        description: d.description,
        dateDebut: d.dateDebut,
        dateFin: d.dateFin,
        lieu: d.lieu || null,
        image: d.image || null,
        imageCarte: d.imageCarte || null,
        anneePlan: d.anneePlan,
        visibilite: d.visibilite,
        ...champsInscription(d.modeInscription),
        capacite: d.capacite,
        dateLimiteInscription: d.dateLimiteInscription,
      },
    });
    await enregistrerFormules(tx, existant.id, d.formules);
  });
  } catch (e) {
    if (e instanceof PrismaErreurs.PrismaClientKnownRequestError && e.code === "P2002") return { erreur: MESSAGE_LIBELLE_PRIS };
    throw e;
  }

  await journaliser(session, "evenement.modifie", { type: "evenement", id: existant.id, libelle: d.titre });
  // Les inscrits sont prévenus si la date, l'heure, le lieu ou le titre change.
  const change =
    existant.titre !== d.titre ||
    existant.dateDebut.getTime() !== d.dateDebut.getTime() ||
    (existant.dateFin?.getTime() ?? null) !== (d.dateFin?.getTime() ?? null) ||
    (existant.lieu ?? "") !== (d.lieu ?? "");
  if (change) {
    notifierEvenementModifie(
      { titre: d.titre, dateDebut: d.dateDebut, dateFin: d.dateFin, lieu: d.lieu || null },
      existant.inscriptions.map((i) => ({ prenom: i.membre.prenom, courriel: i.membre.user.email })),
    );
  }
  revaliderEvenements();
  revalidatePath("/membres/administration/inscriptions");
  redirect(`/membres/administration/evenements/${existant.id}?message=evenement-modifie`);
}

export async function supprimerEvenementAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.gerer");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Événement introuvable." };

  const evenement = await prisma.evenement.findUnique({
    where: { id: id.data },
    select: { id: true, titre: true, dateDebut: true, inscriptions: { select: { membre: { select: { prenom: true, user: { select: { email: true } } } } } } },
  });
  if (!evenement) return { erreur: "Événement introuvable (déjà supprimé ?)." };

  // Les lignes d'inscription publique protègent leur formule (onDelete: Restrict) :
  // on supprime d'abord les inscriptions du public pour pouvoir supprimer l'événement.
  await prisma.$transaction([
    prisma.inscriptionPubliqueEvenement.deleteMany({ where: { evenementId: evenement.id } }),
    prisma.evenement.delete({ where: { id: evenement.id } }),
  ]);
  await journaliser(session, "evenement.supprime", { type: "evenement", id: evenement.id, libelle: evenement.titre });
  if (evenement.dateDebut > new Date()) {
    notifierEvenementAnnule(
      evenement.titre,
      evenement.dateDebut,
      evenement.inscriptions.map((i) => ({ prenom: i.membre.prenom, courriel: i.membre.user.email })),
    );
  }

  revaliderEvenements();
  redirect("/membres/administration/evenements?message=evenement-supprime");
}

// ───────────── Paiement hors ligne et billets des inscriptions publiques ─────────────

const schemaInscriptionId = z.string().trim().min(1).max(50);

function revaliderInscription(evenementId: string, code?: string) {
  revalidatePath("/membres/administration/inscriptions");
  revalidatePath(`/membres/administration/inscriptions/${evenementId}`);
  revalidatePath(`/evenements/${evenementId}`);
  if (code) revalidatePath(`/evenements/${evenementId}/billet/${code}`);
}

export async function marquerBilletUtiliseAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.gerer");
  const id = schemaInscriptionId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Inscription introuvable." };

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({
    where: { id: id.data },
    select: {
      id: true,
      prenom: true,
      nom: true,
      code: true,
      statut: true,
      utiliseeLe: true,
      evenementId: true,
    },
  });
  if (!inscription) return { erreur: "Inscription introuvable." };
  if (inscription.statut === "ANNULEE") return { erreur: "Cette inscription est annulée." };
  if (inscription.statut !== "PAYEE") return { erreur: "Le paiement n'est pas encore confirmé." };
  if (inscription.utiliseeLe) return { succes: "Ce billet a déjà été scanné." };

  const resultat = await prisma.inscriptionPubliqueEvenement.updateMany({
    where: { id: inscription.id, statut: "PAYEE", utiliseeLe: null },
    data: { utiliseeLe: new Date() },
  });
  if (resultat.count === 0) return { erreur: "Ce billet vient d'être utilisé sur un autre appareil." };

  await journaliser(session, "evenement.billet.utilise", {
    type: "inscription-publique",
    id: inscription.id,
    libelle: `${inscription.prenom} ${inscription.nom}`,
  }, { code: inscription.code });

  revaliderInscription(inscription.evenementId, inscription.code);
  return { succes: `Entrée validée pour ${inscription.prenom} ${inscription.nom}.` };
}
