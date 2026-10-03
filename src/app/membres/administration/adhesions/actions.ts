"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { CATEGORIES_COTISATION } from "@/lib/adhesion";
import { exigerPermission } from "@/lib/autorisation";
import { montantsParCategorie } from "@/lib/cotisations";
import { anneeCourante } from "@/lib/dates";
import { courrielAdhesionRefusee, envoyerCourriel } from "@/lib/email";
import { creerInvitation } from "@/lib/invitation";
import { journaliser } from "@/lib/journal";
import { hacherMotDePasse } from "@/lib/mot-de-passe";
import { prisma } from "@/lib/prisma";
import { notifierAvisCotisation } from "@/lib/notifications";

/** Résultat d'une décision ; `lien` n'est transmis qu'une fois, à l'écran de l'administrateur. */
export type EtatDecision = { erreur?: string; succes?: string; lien?: string; envoye?: boolean } | undefined;

const schemaId = z.string().trim().min(1).max(50);

function revaliderAdhesions(id: string) {
  revalidatePath("/membres/administration/adhesions");
  revalidatePath(`/membres/administration/adhesions/${id}`);
  revalidatePath("/membres/administration");
  revalidatePath("/membres/administration/apercu");
  revalidatePath("/membres/administration/cotisations");
  revalidatePath("/membres/annuaire");
}

export async function accepterDemandeAction(_etat: EtatDecision, formData: FormData): Promise<EtatDecision> {
  const session = await exigerPermission("adhesions.valider");
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Demande introuvable." };

  const demande = await prisma.demandeAdhesion.findUnique({ where: { id: id.data } });
  if (!demande) return { erreur: "Demande introuvable." };
  if (demande.statut !== "EN_ATTENTE") return { erreur: "Cette demande a déjà été traitée." };

  const existant = await prisma.user.findFirst({
    where: { email: { equals: demande.courriel, mode: "insensitive" } },
    select: { id: true },
  });
  if (existant) {
    return { erreur: "Un compte existe déjà avec ce courriel : refusez la demande (doublon) ou modifiez la fiche du membre existant." };
  }

  const annee = anneeCourante();
  const montant = (await montantsParCategorie())[demande.categorieCotisation];
  // Mot de passe aléatoire jamais communiqué : le membre choisit le sien via le lien d'invitation.
  const passwordHash = await hacherMotDePasse(randomBytes(32).toString("base64url"));

  let user: { id: string; membre: { id: string } | null };
  try {
    user = await prisma.$transaction(async (tx) => {
      const cree = await tx.user.create({
        data: {
          email: demande.courriel.toLowerCase(),
          passwordHash,
          role: "MEMBRE",
          doitChangerMotDePasse: true,
          membre: {
            create: {
              prenom: demande.prenom,
              nom: demande.nom,
              telephone: demande.telephone,
              ville: demande.ville,
              pays: demande.pays,
              organisation: demande.organisation,
              categorieCotisation: demande.categorieCotisation,
              // Nouveau membre : la cotisation est due à la date d'adhésion (délai de grâce ensuite).
              cotisations: { create: { annee, montant, statut: "EN_ATTENTE", echeance: new Date() } },
            },
          },
        },
        select: { id: true, membre: { select: { id: true } } },
      });
      // Mise à jour conditionnelle : si deux personnes valident en même temps, une seule réussit.
      const { count } = await tx.demandeAdhesion.updateMany({
        where: { id: demande.id, statut: "EN_ATTENTE" },
        data: { statut: "ACCEPTEE", traiteeLe: new Date(), traiteeParId: session.user.id, membreId: cree.membre!.id },
      });
      if (count === 0) throw new Error("DEJA_TRAITEE");
      return cree;
    });
  } catch (e) {
    if (e instanceof Error && e.message === "DEJA_TRAITEE") return { erreur: "Cette demande vient d'être traitée par quelqu'un d'autre." };
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { erreur: "Un compte existe déjà avec ce courriel." };
    throw e;
  }

  const { lien, envoye } = await creerInvitation(user.id, { courriel: demande.courriel, prenom: demande.prenom });
  const cotisation = await prisma.cotisation.findFirst({ where: { membreId: user.membre!.id, annee }, select: { id: true } });
  if (cotisation) notifierAvisCotisation([cotisation.id]);
  await journaliser(
    session,
    "adhesion.acceptee",
    { type: "membre", id: user.membre!.id, libelle: `${demande.prenom} ${demande.nom}` },
    { categorie: CATEGORIES_COTISATION[demande.categorieCotisation].libelle, cotisation: `${annee} : ${montant} $` },
  );
  revaliderAdhesions(demande.id);
  return {
    succes: `${demande.prenom} ${demande.nom} est maintenant membre. Une cotisation ${annee} de ${montant} $ « En attente » a été ouverte.`,
    lien,
    envoye,
  };
}

const schemaRefus = z.object({
  id: schemaId,
  motif: z.string().trim().min(5, "Indiquez le motif du refus (5 caractères au minimum).").max(1000, "Motif trop long (1 000 caractères max)."),
  informer: z.boolean(),
});

export async function refuserDemandeAction(_etat: EtatDecision, formData: FormData): Promise<EtatDecision> {
  const session = await exigerPermission("adhesions.valider");
  const resultat = schemaRefus.safeParse({ id: formData.get("id"), motif: formData.get("motif") ?? "", informer: formData.get("informer") === "oui" });
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const { id, motif, informer } = resultat.data;

  const demande = await prisma.demandeAdhesion.findUnique({ where: { id } });
  if (!demande) return { erreur: "Demande introuvable." };
  const { count } = await prisma.demandeAdhesion.updateMany({
    where: { id, statut: "EN_ATTENTE" },
    data: { statut: "REFUSEE", traiteeLe: new Date(), traiteeParId: session.user.id, motifRefus: motif },
  });
  if (count === 0) return { erreur: "Cette demande a déjà été traitée." };

  let envoye = false;
  if (informer) {
    try {
      envoye = await envoyerCourriel({ a: demande.courriel, type: "adhesion.refus", ...courrielAdhesionRefusee(demande.prenom, motif) });
    } catch (e) {
      console.error(`Demande ${id} : échec du courriel de refus`, e);
    }
  }
  await journaliser(session, "adhesion.refusee", { type: "demande", id, libelle: `${demande.prenom} ${demande.nom}` }, { motif });
  revaliderAdhesions(id);
  return {
    succes: `La demande de ${demande.prenom} ${demande.nom} a été refusée.${informer ? (envoye ? " La personne a été informée par courriel." : " Le courriel n'a pas pu partir (envoi non configuré) : informez-la directement.") : ""}`,
  };
}

export async function renvoyerInvitationAction(_etat: EtatDecision, formData: FormData): Promise<EtatDecision> {
  const session = await exigerPermission("membres.modifier");
  const id = schemaId.safeParse(formData.get("membreId"));
  if (!id.success) return { erreur: "Membre introuvable." };
  const membre = await prisma.membre.findUnique({
    where: { id: id.data },
    select: { id: true, prenom: true, nom: true, statut: true, user: { select: { id: true, email: true, role: true } } },
  });
  if (!membre) return { erreur: "Membre introuvable." };
  // Un lien d'invitation permet de prendre la main sur le compte : réservé aux administrateurs pour l'équipe.
  if (membre.user.role !== "MEMBRE" && session.user.role !== "ADMIN") {
    return { erreur: "Seul un administrateur peut générer un lien pour un membre de l'équipe." };
  }
  if (membre.statut !== "ACTIF") return { erreur: "Le membre doit être actif pour recevoir un lien d'accès." };

  const { lien, envoye } = await creerInvitation(membre.user.id, { courriel: membre.user.email, prenom: membre.prenom });
  await journaliser(session, "membre.invitation", { type: "membre", id: membre.id, libelle: `${membre.prenom} ${membre.nom}` });
  return { succes: "Un nouveau lien d'accès a été créé ; les liens précédents sont annulés.", lien, envoye };
}
