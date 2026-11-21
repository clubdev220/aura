"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerPermission } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { PLAN_NB_ANNEES, type EtatFormulaire } from "@/lib/contenu";
import { analyserDateHeure } from "@/lib/dates";
import { analyserFormules } from "@/lib/evenements";
import { urlBillet } from "@/lib/billets";
import { prisma } from "@/lib/prisma";
import {
  notifierAnnonce,
  notifierBilletPret,
  notifierEvenementAnnule,
  notifierEvenementModifie,
  notifierInscriptionAnnulee,
} from "@/lib/notifications";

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
    inscriptionPublique: z.boolean(),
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
    formules: z.string().max(5000, "La liste des formules est trop longue."),
  })
  .refine((d) => !d.dateFinSaisie || d.dateFin !== null, { message: "Date de fin invalide.", path: ["dateFin"] })
  .refine((d) => !d.dateFin || d.dateFin >= d.dateDebut, {
    message: "La date de fin doit être postérieure à la date de début.",
    path: ["dateFin"],
  })
  .refine((d) => !d.dateLimiteInscription || d.dateLimiteInscription <= d.dateDebut, {
    message: "La date limite d'inscription doit être antérieure au début de l'événement.",
    path: ["dateLimiteInscription"],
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
    inscriptionPublique: formData.get("inscriptionPublique") === "oui",
    capacite: String(formData.get("capacite") ?? ""),
    dateLimiteInscription: String(formData.get("dateLimiteInscription") ?? ""),
    formules: String(formData.get("formules") ?? ""),
  });
  if (!resultat.success) return { erreur: resultat.error.issues[0].message } as const;

  const d = resultat.data;
  const formules = analyserFormules(d.formules);
  if (formules.erreur) return { erreur: formules.erreur } as const;
  if (d.inscriptionPublique && formules.formules.length === 0) {
    return { erreur: "Ajoutez au moins une formule pour ouvrir les inscriptions publiques." } as const;
  }

  return { data: { ...d, formules: formules.formules } } as const;
}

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
      inscriptionPublique: d.inscriptionPublique,
      capacite: d.capacite,
      dateLimiteInscription: d.dateLimiteInscription,
      formules: d.inscriptionPublique
        ? {
            create: d.formules.map((f, i) => ({
              libelle: f.libelle,
              prix: f.prix,
              placesParFormule: f.placesParFormule,
              ordre: i,
            })),
          }
        : undefined,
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
        inscriptionPublique: d.inscriptionPublique,
        capacite: d.capacite,
        dateLimiteInscription: d.dateLimiteInscription,
      },
    });

    // Les formules retirées sont désactivées : leurs inscriptions passées restent lisibles.
    await tx.formuleEvenement.updateMany({
      where: { evenementId: existant.id },
      data: { actif: false },
    });
    if (d.inscriptionPublique) {
      for (const [i, f] of d.formules.entries()) {
        await tx.formuleEvenement.upsert({
          where: { evenementId_libelle: { evenementId: existant.id, libelle: f.libelle } },
          create: {
            evenementId: existant.id,
            libelle: f.libelle,
            prix: f.prix,
            placesParFormule: f.placesParFormule,
            ordre: i,
            actif: true,
          },
          update: {
            prix: f.prix,
            placesParFormule: f.placesParFormule,
            ordre: i,
            actif: true,
          },
        });
      }
    }
  });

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
  redirect("/membres/administration/evenements?message=evenement-modifie");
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
  revalidatePath("/membres/administration/evenements");
  revalidatePath(`/membres/administration/evenements/${evenementId}`);
  revalidatePath(`/evenements/${evenementId}`);
  if (code) revalidatePath(`/evenements/${evenementId}/billet/${code}`);
}

export async function marquerInscriptionPayeeAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.gerer");
  const id = schemaInscriptionId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Inscription introuvable." };

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({
    where: { id: id.data },
    select: {
      id: true,
      prenom: true,
      nom: true,
      courriel: true,
      code: true,
      statut: true,
      evenementId: true,
      evenement: { select: { id: true, titre: true, dateDebut: true, dateFin: true, lieu: true } },
    },
  });
  if (!inscription) return { erreur: "Inscription introuvable." };
  if (inscription.statut === "ANNULEE") {
    return { erreur: "Cette inscription est annulée : impossible de confirmer le paiement." };
  }
  if (inscription.statut === "PAYEE") return { succes: "Le paiement de cette inscription est déjà confirmé." };

  const maintenant = new Date();
  await prisma.inscriptionPubliqueEvenement.update({
    where: { id: inscription.id },
    data: { statut: "PAYEE", payeeLe: maintenant, annuleeLe: null, billetEnvoyeLe: maintenant },
  });

  await journaliser(session, "evenement.inscription.payee", {
    type: "inscription-publique",
    id: inscription.id,
    libelle: `${inscription.prenom} ${inscription.nom} — ${inscription.evenement.titre}`,
  }, { code: inscription.code });

  notifierBilletPret({
    prenom: inscription.prenom,
    courriel: inscription.courriel,
    evenement: inscription.evenement,
    code: inscription.code,
    urlBillet: urlBillet(inscription.evenementId, inscription.code),
  });

  revaliderInscription(inscription.evenementId, inscription.code);
  return { succes: `Paiement confirmé. Le billet QR a été envoyé à ${inscription.courriel}.` };
}

export async function annulerInscriptionPubliqueAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await exigerPermission("evenements.gerer");
  const id = schemaInscriptionId.safeParse(formData.get("inscriptionId"));
  if (!id.success) return { erreur: "Inscription introuvable." };
  const motif = String(formData.get("motif") ?? "").trim().slice(0, 500) || null;

  const inscription = await prisma.inscriptionPubliqueEvenement.findUnique({
    where: { id: id.data },
    select: {
      id: true,
      prenom: true,
      nom: true,
      courriel: true,
      code: true,
      statut: true,
      evenementId: true,
      evenement: { select: { titre: true } },
    },
  });
  if (!inscription) return { erreur: "Inscription introuvable." };
  if (inscription.statut === "ANNULEE") return { succes: "Cette inscription est déjà annulée." };

  await prisma.inscriptionPubliqueEvenement.update({
    where: { id: inscription.id },
    data: { statut: "ANNULEE", annuleeLe: new Date() },
  });

  await journaliser(session, "evenement.inscription.annulee", {
    type: "inscription-publique",
    id: inscription.id,
    libelle: `${inscription.prenom} ${inscription.nom} — ${inscription.evenement.titre}`,
  }, { code: inscription.code, motif });

  notifierInscriptionAnnulee({
    prenom: inscription.prenom,
    courriel: inscription.courriel,
    evenement: inscription.evenement,
    motif,
  });

  revaliderInscription(inscription.evenementId, inscription.code);
  return { succes: "L'inscription est annulée. Le participant a été prévenu par courriel." };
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
