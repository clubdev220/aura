"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { MESSAGE_ACCES_REFUSE, sessionAvec, type EtatFormulaire } from "@/lib/autorisation";
import { LIBELLES_STATUT_COTISATION, MODES_PAIEMENT, montantsParCategorie, premierJanvier, prochainNumeroRecu } from "@/lib/cotisations";
import { analyserDate } from "@/lib/dates";
import { journaliser } from "@/lib/journal";
import { notifierAvisCotisation, notifierPaiementValide } from "@/lib/notifications";

const cotisationSchema = z
  .object({
    membreId: z.string().min(1, "Membre requis.").max(64),
    annee: z.coerce.number("Année invalide.").int("Année invalide.").min(2000, "Année invalide.").max(2100, "Année invalide."),
    montant: z
      .string()
      .trim()
      .transform((v) => (v === "" ? "0" : v.replace(",", ".").replace(/\s/g, "")))
      .pipe(z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, "Montant invalide (ex. 50 ou 50,00).")),
    statut: z.enum(["PAYEE", "EN_ATTENTE", "EN_RETARD"], "Statut invalide."),
    modePaiement: z.union([z.enum(MODES_PAIEMENT as [string, ...string[]]), z.literal("")]),
    datePaiement: z.string().trim(),
    reference: z.string().trim().max(100, "Référence trop longue (100 caractères max)."),
    note: z.string().trim().max(500, "Note trop longue (500 caractères max)."),
  })
  .superRefine((d, ctx) => {
    if (d.statut !== "PAYEE") return;
    if (!d.modePaiement) ctx.addIssue({ code: "custom", message: "Indiquez le mode de paiement." });
    if (!d.datePaiement || !analyserDate(d.datePaiement)) ctx.addIssue({ code: "custom", message: "Indiquez une date de paiement valide." });
    else if (analyserDate(d.datePaiement)! > new Date()) ctx.addIssue({ code: "custom", message: "La date de paiement ne peut pas être dans le futur." });
  });

export async function enregistrerCotisationAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await sessionAvec("cotisations.gerer");
  if (!session) return { erreur: MESSAGE_ACCES_REFUSE };

  const resultat = cotisationSchema.safeParse({
    membreId: formData.get("membreId") ?? "",
    annee: formData.get("annee") ?? "",
    montant: formData.get("montant") ?? "",
    statut: formData.get("statut") ?? "EN_ATTENTE",
    modePaiement: formData.get("modePaiement") ?? "",
    datePaiement: formData.get("datePaiement") ?? "",
    reference: formData.get("reference") ?? "",
    note: formData.get("note") ?? "",
  });
  if (!resultat.success) return { erreur: resultat.error.issues[0]?.message ?? "Champs invalides." };
  const d = resultat.data;

  const membre = await prisma.membre.findUnique({ where: { id: d.membreId }, select: { id: true, prenom: true, nom: true, dateAdhesion: true } });
  if (!membre) return { erreur: "Membre introuvable." };

  const existante = await prisma.cotisation.findUnique({ where: { membreId_annee: { membreId: d.membreId, annee: d.annee } } });
  const payee = d.statut === "PAYEE";
  const nouvellementPayee = payee && existante?.statut !== "PAYEE";

  const donnees = {
    montant: d.montant,
    statut: d.statut,
    datePaiement: payee ? analyserDate(d.datePaiement) : null,
    modePaiement: payee ? (d.modePaiement as (typeof MODES_PAIEMENT)[number]) : null,
    reference: payee ? d.reference || null : null,
    note: d.note || null,
    // Qui a validé le paiement, et quand (conservé tant que la cotisation reste payée).
    ...(nouvellementPayee ? { valideeLe: new Date(), valideeParId: session.user.id } : {}),
    ...(!payee ? { valideeLe: null, valideeParId: null } : {}),
  };

  // Le numéro de reçu est attribué au premier paiement et conservé ensuite (pas de trou ni de doublon).
  for (let essai = 0; essai < 3; essai++) {
    try {
      await prisma.$transaction(async (tx) => {
        const numeroRecu = payee && !existante?.numeroRecu ? await prochainNumeroRecu(tx, d.annee) : undefined;
        await tx.cotisation.upsert({
          where: { membreId_annee: { membreId: d.membreId, annee: d.annee } },
          create: {
            membreId: d.membreId,
            annee: d.annee,
            echeance: membre.dateAdhesion.getFullYear() === d.annee ? membre.dateAdhesion : premierJanvier(d.annee),
            ...donnees,
            ...(numeroRecu ? { numeroRecu } : {}),
          },
          update: { ...donnees, ...(numeroRecu ? { numeroRecu } : {}) },
        });
      });
      break;
    } catch (e) {
      // Deux validations simultanées ont pu obtenir le même numéro : on réessaie.
      if (essai < 2 && e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
  }

  await journaliser(
    session,
    "cotisation.enregistree",
    { type: "membre", id: membre.id, libelle: `${membre.prenom} ${membre.nom}` },
    {
      annee: d.annee,
      montant: d.montant,
      avant: existante ? LIBELLES_STATUT_COTISATION[existante.statut] : "aucune",
      apres: LIBELLES_STATUT_COTISATION[d.statut],
    },
  );
  if (payee && nouvellementPayee) {
    const c = await prisma.cotisation.findUnique({ where: { membreId_annee: { membreId: d.membreId, annee: d.annee } }, select: { id: true } });
    if (c) notifierPaiementValide(c.id);
  }
  revalidatePath("/membres/administration/cotisations");
  revalidatePath("/membres");
  return { succes: payee && nouvellementPayee ? "Paiement validé : le reçu est disponible et envoyé au membre." : "Cotisation enregistrée." };
}

export async function genererCotisationsAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const session = await sessionAvec("cotisations.gerer");
  if (!session) return { erreur: MESSAGE_ACCES_REFUSE };
  const annee = Number(formData.get("annee"));
  const courante = new Date().getFullYear();
  if (!Number.isInteger(annee) || annee < courante - 1 || annee > courante + 1) return { erreur: "Année invalide." };

  const [montants, membres] = await Promise.all([
    montantsParCategorie(),
    prisma.membre.findMany({
      where: { statut: "ACTIF", cotisations: { none: { annee } } },
      select: { id: true, categorieCotisation: true, dateAdhesion: true },
    }),
  ]);
  if (membres.length === 0) return { succes: `Tous les membres actifs ont déjà une cotisation ${annee}.` };

  const { count } = await prisma.cotisation.createMany({
    data: membres.map((m) => ({
      membreId: m.id,
      annee,
      // Sans catégorie connue (membres antérieurs au formulaire d'adhésion), le tarif Individuel s'applique.
      montant: montants[m.categorieCotisation ?? "INDIVIDUEL"],
      statut: "EN_ATTENTE" as const,
      echeance: m.dateAdhesion.getFullYear() === annee ? m.dateAdhesion : premierJanvier(annee),
    })),
    skipDuplicates: true,
  });

  const creees = await prisma.cotisation.findMany({ where: { annee, membreId: { in: membres.map((m) => m.id) }, statut: "EN_ATTENTE" }, select: { id: true } });
  notifierAvisCotisation(creees.map((c) => c.id));
  await journaliser(session, "cotisation.generees", { type: "annee", libelle: String(annee) }, { annee, cotisations: count });
  revalidatePath("/membres/administration/cotisations");
  revalidatePath("/membres");
  return { succes: `${count} cotisation(s) ${annee} créée(s) « En attente » ; un avis de cotisation est envoyé à chaque membre.` };
}
