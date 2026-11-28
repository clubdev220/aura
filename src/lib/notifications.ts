// Notifications par courriel de L'AURA : un seul endroit pour savoir qui reçoit quoi.
// Les envois se font après la réponse (after) : une panne de messagerie ne bloque jamais une action.

import { createHmac, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import type { Evenement, StatutMembre } from "@/generated/prisma/client";
import { CATEGORIES_COTISATION, LIBELLES_STATUT_MEMBRE } from "@/lib/adhesion";
import { LIBELLES_POSTE } from "@/lib/contenu";
import { formaterMontant, LIBELLES_MODE_PAIEMENT } from "@/lib/cotisations";
import { formaterDate, formaterDateHeure } from "@/lib/dates";
import { chargerInscriptionPourBillet, genererBilletPdf } from "@/lib/billet-pdf";
import { formaterPrix } from "@/lib/evenements";
import { courrielInterne, envoyerCourriel, gabarit } from "@/lib/email";
import { lireParametre } from "@/lib/parametres";
import { LIBELLES_ROLE, type Role } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { chargerCotisationPourRecu, genererRecuPdf } from "@/lib/recu-pdf";
import type { PosteCA } from "@/generated/prisma/client";

/** Adresse publique du site, pour les liens des courriels. */
export function urlSite(chemin = ""): string {
  const brute = process.env.AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try {
    return new URL(chemin, new URL(brute).origin).toString();
  } catch {
    return chemin;
  }
}

/** Exécute l'envoi après la réponse, sans jamais faire échouer l'action appelante. */
export function planifier(nom: string, envoi: () => Promise<unknown>) {
  const executer = async () => {
    try {
      await envoi();
    } catch (e) {
      console.error(`Notification « ${nom} » : échec`, e);
    }
  };
  try {
    after(executer);
  } catch {
    // Hors d'une requête (tâche planifiée, script) : envoi immédiat.
    void executer();
  }
}

const SIGNATURE_SECURITE = "Si vous n'êtes pas à l'origine de ce changement, contactez immédiatement L'AURA en répondant à ce courriel.";

// ───────────────────────────── Sécurité et compte ─────────────────────────────

export function notifierMotDePasseModifie(courriel: string, prenom: string, viaLien: boolean) {
  planifier("mot de passe modifié", () =>
    envoyerCourriel({
      a: courriel,
      type: "compte.mot-de-passe",
      sujet: "Votre mot de passe L'AURA a été modifié",
      ...gabarit({
        titre: "Mot de passe modifié",
        paragraphes: [
          `Bonjour ${prenom},`,
          viaLien
            ? "Le mot de passe de votre compte membre vient d'être défini à l'aide d'un lien de réinitialisation ou d'invitation."
            : "Le mot de passe de votre compte membre vient d'être modifié depuis la page « Mon compte ».",
          "Par sécurité, toutes les sessions ouvertes avec l'ancien mot de passe ont été déconnectées.",
        ],
        bouton: { libelle: "Se connecter", url: urlSite("/connexion") },
        note: SIGNATURE_SECURITE,
      }),
    }),
  );
}

export function notifierCourrielModifie(ancien: string, nouveau: string, prenom: string) {
  const contenu = (destinataire: "ancien" | "nouveau") =>
    gabarit({
      titre: "Adresse de connexion modifiée",
      paragraphes: [
        `Bonjour ${prenom},`,
        `Un administrateur de L'AURA a remplacé l'adresse courriel de votre compte membre : ${ancien} → ${nouveau}.`,
        destinataire === "nouveau"
          ? "C'est désormais cette adresse qui vous sert d'identifiant de connexion et qui reçoit les courriels de L'AURA."
          : "Cette adresse ne recevra plus les courriels de L'AURA.",
      ],
      note: SIGNATURE_SECURITE,
    });
  planifier("courriel modifié", async () => {
    await envoyerCourriel({ a: ancien, type: "compte.courriel", sujet: "Adresse de connexion modifiée — L'AURA", ...contenu("ancien") });
    await envoyerCourriel({ a: nouveau, type: "compte.courriel", sujet: "Adresse de connexion modifiée — L'AURA", ...contenu("nouveau") });
  });
}

export function notifierRoleModifie(courriel: string, prenom: string, role: Role) {
  planifier("rôle modifié", () =>
    envoyerCourriel({
      a: courriel,
      type: "compte.role",
      sujet: `Votre rôle sur le site de L'AURA : ${LIBELLES_ROLE[role]}`,
      ...gabarit({
        titre: "Votre rôle a changé",
        paragraphes: [
          `Bonjour ${prenom},`,
          role === "MEMBRE"
            ? "Votre accès à l'administration du site a été retiré : vous conservez votre espace membre."
            : `Vous disposez désormais du rôle « ${LIBELLES_ROLE[role]} » dans l'espace membres. Les nouvelles rubriques apparaissent dans le menu « Administration ».`,
        ],
        bouton: { libelle: "Ouvrir l'espace membres", url: urlSite("/membres") },
        note: SIGNATURE_SECURITE,
      }),
    }),
  );
}

export function notifierStatutModifie(courriel: string, prenom: string, statut: StatutMembre) {
  const paragraphes: Record<StatutMembre, string[]> = {
    ACTIF: ["Votre adhésion à L'AURA est de nouveau active : vous avez retrouvé l'accès à l'espace membres."],
    SUSPENDU: [
      "Votre adhésion à L'AURA est suspendue : l'accès à l'espace membres et les avantages membres sont interrompus.",
      "Conformément aux règlements administratifs, vous pouvez adresser une réponse écrite au conseil d'administration en répondant à ce courriel.",
    ],
    INACTIF: ["Votre adhésion à L'AURA a pris fin : votre compte est désormais celui d'un ancien membre et l'accès à l'espace membres est fermé."],
  };
  planifier("statut modifié", () =>
    envoyerCourriel({
      a: courriel,
      type: "compte.statut",
      sujet: `Votre adhésion à L'AURA : ${LIBELLES_STATUT_MEMBRE[statut].toLowerCase()}`,
      ...gabarit({
        titre: `Statut de votre adhésion : ${LIBELLES_STATUT_MEMBRE[statut]}`,
        paragraphes: [`Bonjour ${prenom},`, ...paragraphes[statut]],
        bouton: statut === "ACTIF" ? { libelle: "Se connecter", url: urlSite("/connexion") } : undefined,
        note: "Pour toute question, répondez simplement à ce courriel.",
      }),
      repondreA: courrielInterne() ?? undefined,
    }),
  );
}

// ───────────────────────────── Cotisations ─────────────────────────────

/** Avis de cotisation : les règlements prévoient que les membres soient informés par écrit des cotisations dues. */
export function notifierAvisCotisation(cotisationIds: string[]) {
  if (cotisationIds.length === 0) return;
  planifier("avis de cotisation", async () => {
    const instructions = await lireParametre("instructionsPaiement");
    const cotisations = await prisma.cotisation.findMany({
      where: { id: { in: cotisationIds } },
      include: { membre: { select: { prenom: true, categorieCotisation: true, statut: true, user: { select: { email: true } } } } },
    });
    for (const c of cotisations) {
      if (c.membre.statut !== "ACTIF") continue;
      await envoyerCourriel({
        a: c.membre.user.email,
        type: "cotisation.avis",
        sujet: `Avis de cotisation ${c.annee} — L'AURA`,
        ...gabarit({
          titre: `Votre cotisation annuelle ${c.annee}`,
          paragraphes: [
            `Bonjour ${c.membre.prenom},`,
            `Votre cotisation ${c.annee} à L'AURA s'élève à ${formaterMontant(c.montant)}` +
              (c.membre.categorieCotisation ? ` (catégorie ${CATEGORIES_COTISATION[c.membre.categorieCotisation].libelle})` : "") +
              (c.echeance ? `, à régler à partir du ${formaterDate(c.echeance)}.` : "."),
            instructions,
            "Elle garantit l'indépendance de l'organisation et la pérennité de ses programmes. Merci pour votre engagement !",
          ],
          bouton: { libelle: "Voir mon tableau de bord", url: urlSite("/membres") },
          note: "Un reçu vous sera envoyé dès la validation de votre paiement par la trésorerie.",
        }),
        repondreA: courrielInterne() ?? undefined,
      });
    }
  });
}

export function notifierPaiementValide(cotisationId: string) {
  planifier("paiement validé", async () => {
    const c = await chargerCotisationPourRecu(cotisationId);
    if (!c || c.statut !== "PAYEE" || !c.numeroRecu) return;
    const pdf = await genererRecuPdf(c);
    await envoyerCourriel({
      a: c.membre.user.email,
      type: "cotisation.recu",
      sujet: `Reçu de votre cotisation ${c.annee} — ${c.numeroRecu}`,
      ...gabarit({
        titre: "Paiement reçu, merci !",
        paragraphes: [
          `Bonjour ${c.membre.prenom},`,
          `La trésorerie de L'AURA confirme la réception de votre cotisation ${c.annee} : ${formaterMontant(c.montant)}` +
            (c.modePaiement ? ` par ${LIBELLES_MODE_PAIEMENT[c.modePaiement].toLowerCase()}` : "") +
            (c.datePaiement ? ` le ${formaterDate(c.datePaiement)}` : "") +
            ".",
          `Votre reçu ${c.numeroRecu} est joint à ce courriel ; il reste aussi téléchargeable depuis votre tableau de bord.`,
        ],
        bouton: { libelle: "Mon tableau de bord", url: urlSite("/membres") },
      }),
      pieces: [{ nom: `recu-${c.numeroRecu}.pdf`, contenu: pdf, mime: "application/pdf" }],
    });
  });
}

/** Rappel avant la fin du délai de grâce ou avis de retard (tâche quotidienne). */
export async function envoyerRappelCotisation(cotisationId: string, nature: "rappel" | "retard") {
  const c = await prisma.cotisation.findUnique({
    where: { id: cotisationId },
    include: { membre: { select: { prenom: true, user: { select: { email: true } } } } },
  });
  if (!c) return;
  const instructions = await lireParametre("instructionsPaiement");
  await envoyerCourriel({
    a: c.membre.user.email,
    type: nature === "rappel" ? "cotisation.rappel" : "cotisation.retard",
    sujet: nature === "rappel" ? `Rappel : cotisation ${c.annee} à régler — L'AURA` : `Cotisation ${c.annee} en retard — L'AURA`,
    ...gabarit({
      titre: nature === "rappel" ? `Rappel : votre cotisation ${c.annee}` : `Votre cotisation ${c.annee} est en retard`,
      paragraphes: [
        `Bonjour ${c.membre.prenom},`,
        nature === "rappel"
          ? `Votre cotisation ${c.annee} (${formaterMontant(c.montant)}) n'a pas encore été reçue. Le délai de grâce se termine dans quelques jours.`
          : `Votre cotisation ${c.annee} (${formaterMontant(c.montant)}) n'a pas été reçue dans le délai de grâce prévu par la Convention d'adhésion. Un défaut de paiement peut entraîner la suspension des avantages membres.`,
        instructions,
      ],
      bouton: { libelle: "Voir mon tableau de bord", url: urlSite("/membres") },
      note: "Si vous avez déjà payé, ignorez ce message : la trésorerie le validera prochainement.",
    }),
    repondreA: courrielInterne() ?? undefined,
  });
}

export async function envoyerResumeRetards(lignes: { nom: string; annee: number; montant: string }[]) {
  const destinataire = courrielInterne();
  if (!destinataire || lignes.length === 0) return;
  await envoyerCourriel({
    a: destinataire,
    type: "interne.retards",
    sujet: `[Trésorerie] ${lignes.length} cotisation(s) passée(s) en retard`,
    ...gabarit({
      titre: "Nouvelles cotisations en retard",
      paragraphes: [
        "Les cotisations suivantes viennent de dépasser le délai de grâce ; les membres concernés ont reçu un avis :",
        lignes.map((l) => `• ${l.nom} — ${l.annee} — ${l.montant}`).join("\n"),
        "Selon la Convention, il revient au conseil de décider d'une éventuelle suspension.",
      ],
      bouton: { libelle: "Ouvrir les cotisations", url: urlSite("/membres/administration/cotisations?filtre=EN_RETARD") },
    }),
  });
}

// ───────────────────────────── Événements ─────────────────────────────

function descriptionEvenement(e: Pick<Evenement, "dateDebut" | "dateFin" | "lieu">) {
  return `${formaterDateHeure(e.dateDebut)}${e.dateFin ? ` → ${formaterDateHeure(e.dateFin)}` : ""}${e.lieu ? ` · ${e.lieu}` : ""}`;
}

export function notifierInscriptionEvenement(membreId: string, evenementId: string) {
  planifier("inscription à un événement", async () => {
    const [m, e] = await Promise.all([
      prisma.membre.findUnique({ where: { id: membreId }, select: { prenom: true, user: { select: { email: true } } } }),
      prisma.evenement.findUnique({ where: { id: evenementId } }),
    ]);
    if (!m || !e) return;
    await envoyerCourriel({
      a: m.user.email,
      type: "evenement.inscription",
      sujet: `Inscription confirmée : ${e.titre}`,
      ...gabarit({
        titre: "Inscription confirmée",
        paragraphes: [`Bonjour ${m.prenom},`, `Vous êtes inscrit(e) à « ${e.titre} ».`, descriptionEvenement(e), "Vous recevrez un rappel la veille."],
        bouton: { libelle: "Voir mes événements", url: urlSite("/membres/evenements") },
        note: "Un empêchement ? Annulez votre participation depuis l'espace membres.",
      }),
    });
  });
}

type Inscrit = { prenom: string; courriel: string };

type LignePublique = { libelle: string; quantite: number; personnes: number; prixUnitaire: number };

/**
 * Inscription à un événement en attente de paiement : confirmation à la personne inscrite
 * (un membre de l'équipe la contactera pour la suite) et avis interne à la trésorerie.
 */
export function notifierInscriptionPubliqueEvenement(d: {
  prenom: string;
  nom: string;
  courriel: string;
  telephone?: string | null;
  message?: string | null;
  evenement: Pick<Evenement, "id" | "titre" | "dateDebut" | "dateFin" | "lieu">;
  lignes: LignePublique[];
  total: number;
  code: string;
  instructions: string;
  urlBillet: string;
  /** Libellé du tarif appliqué (ex. « Membre »). */
  tarif: string;
  /** Inscription saisie par l'équipe : pas d'avis interne. */
  saisieManuelle?: boolean;
}) {
  const recapitulatif = d.lignes
    .map((l) => `${l.quantite} × ${l.libelle} (${l.personnes} pers.) — ${formaterPrix(l.prixUnitaire * l.quantite)}`)
    .join("\n");

  planifier("inscription à un événement", async () => {
    await envoyerCourriel({
      a: d.courriel,
      type: "evenement.inscription.publique",
      sujet: `Inscription reçue : ${d.evenement.titre}`,
      ...gabarit({
        titre: "Votre inscription est bien enregistrée",
        paragraphes: [
          `Bonjour ${d.prenom},`,
          `Nous avons bien reçu votre inscription à « ${d.evenement.titre} ». Merci !`,
          descriptionEvenement(d.evenement),
          `Votre réservation (tarif ${d.tarif.toLowerCase()}) :\n${recapitulatif}`,
          `Total : ${formaterPrix(d.total)}`,
          "Un membre de l'équipe de L'AURA vous contactera prochainement pour la suite de votre inscription : confirmation du paiement et envoi de votre billet.",
          ...(d.instructions ? [`Si vous souhaitez régler dès maintenant : ${d.instructions}`] : []),
          `Code de votre réservation : ${d.code}\nConservez-le : il vous sera demandé pour le paiement et à l'entrée.`,
        ],
        bouton: { libelle: "Voir ma réservation", url: d.urlBillet },
        note: "Votre billet avec code QR devient valable dès que votre paiement est confirmé par L'AURA.",
      }),
    });

    const interne = courrielInterne();
    if (interne && !d.saisieManuelle) {
      await envoyerCourriel({
        a: interne,
        type: "interne.evenement.inscription.publique",
        repondreA: d.courriel,
        sujet: `[Événement] Nouvelle inscription à suivre : ${d.prenom} ${d.nom}`,
        ...gabarit({
          titre: "Nouvelle inscription — paiement à suivre",
          paragraphes: [
            `${d.prenom} ${d.nom} <${d.courriel}>${d.telephone ? ` · ${d.telephone}` : ""}`,
            `Événement : ${d.evenement.titre}`,
            `Tarif : ${d.tarif}`,
            `Code : ${d.code}`,
            `Réservation :\n${recapitulatif}`,
            `Total : ${formaterMontant(d.total)}`,
            ...(d.message ? [`Message : ${d.message}`] : []),
            "À faire : contacter la personne pour le paiement, vérifier la réception du virement Interac, puis marquer l'inscription comme payée. Le billet QR est alors envoyé automatiquement.",
          ],
          bouton: { libelle: "Suivre les inscriptions", url: urlSite(`/membres/administration/inscriptions/${d.evenement.id}`) },
        }),
      });
    }
  });
}

/** Envoi du billet QR au participant dès que le paiement est confirmé. */
export function notifierBilletPret(d: {
  prenom: string;
  courriel: string;
  evenement: Pick<Evenement, "id" | "titre" | "dateDebut" | "dateFin" | "lieu">;
  code: string;
  urlBillet: string;
  /** Inscription gratuite (aucun paiement à confirmer). */
  gratuit?: boolean;
}) {
  planifier("billet prêt", async () => {
    // Billet PDF avec code QR en pièce jointe (envoi sans pièce jointe si la fabrication échoue).
    let pieces: { nom: string; contenu: Uint8Array; mime: string }[] = [];
    try {
      const inscription = await chargerInscriptionPourBillet(d.code);
      if (inscription) pieces = [{ nom: `billet-${d.code}.pdf`, contenu: await genererBilletPdf(inscription), mime: "application/pdf" }];
    } catch (e) {
      console.error("Billet PDF : fabrication impossible", e);
    }
    await envoyerCourriel({
      a: d.courriel,
      type: "evenement.billet.pret",
      pieces,
      sujet: `Votre billet est prêt : ${d.evenement.titre}`,
      ...gabarit({
        titre: d.gratuit ? "Inscription confirmée — voici votre billet" : "Paiement confirmé — voici votre billet",
        paragraphes: [
          `Bonjour ${d.prenom},`,
          d.gratuit
            ? `Votre inscription à « ${d.evenement.titre} » est confirmée. Merci !`
            : `Votre paiement pour « ${d.evenement.titre} » est confirmé. Merci !`,
          descriptionEvenement(d.evenement),
          `Code de votre billet : ${d.code}`,
          "Votre billet est joint à ce courriel au format PDF. Présentez son code QR à l'entrée, imprimé ou sur votre téléphone : il ne peut être scanné qu'une seule fois.",
        ],
        bouton: { libelle: "Ouvrir mon billet en ligne", url: d.urlBillet },
        note: "Conservez ce courriel : le billet en ligne reste accessible sans compte.",
      }),
    });
  });
}

/** Prévenir le participant que son inscription est annulée. */
export function notifierInscriptionAnnulee(d: {
  prenom: string;
  courriel: string;
  evenement: Pick<Evenement, "titre">;
  motif?: string | null;
}) {
  planifier("inscription annulée", () =>
    envoyerCourriel({
      a: d.courriel,
      type: "evenement.inscription.annulee",
      sujet: `Inscription annulée : ${d.evenement.titre}`,
      ...gabarit({
        titre: "Votre inscription a été annulée",
        paragraphes: [
          `Bonjour ${d.prenom},`,
          `L'inscription de votre billet pour « ${d.evenement.titre} » a été annulée par l'équipe de L'AURA.`,
          ...(d.motif ? [`Motif : ${d.motif}`] : []),
          "Si vous pensez qu'il s'agit d'une erreur, répondez simplement à ce courriel.",
        ],
        note: "Aucun paiement ne sera prélevé au titre de cette inscription.",
      }),
      repondreA: courrielInterne() ?? undefined,
    }),
  );
}

export function notifierEvenementModifie(e: Pick<Evenement, "titre" | "dateDebut" | "dateFin" | "lieu">, inscrits: Inscrit[]) {
  if (inscrits.length === 0) return;
  planifier("événement modifié", async () => {
    for (const i of inscrits) {
      await envoyerCourriel({
        a: i.courriel,
        type: "evenement.modifie",
        sujet: `Changement : ${e.titre}`,
        ...gabarit({
          titre: "Un événement auquel vous participez a changé",
          paragraphes: [`Bonjour ${i.prenom},`, `Les informations de « ${e.titre} » ont été mises à jour :`, descriptionEvenement(e)],
          bouton: { libelle: "Voir les détails", url: urlSite("/membres/evenements") },
        }),
      });
    }
  });
}

export function notifierEvenementAnnule(titre: string, dateDebut: Date, inscrits: Inscrit[]) {
  if (inscrits.length === 0) return;
  planifier("événement annulé", async () => {
    for (const i of inscrits) {
      await envoyerCourriel({
        a: i.courriel,
        type: "evenement.annule",
        sujet: `Annulé : ${titre}`,
        ...gabarit({
          titre: "Événement annulé",
          paragraphes: [`Bonjour ${i.prenom},`, `L'événement « ${titre} » prévu le ${formaterDateHeure(dateDebut)} est annulé. Votre inscription est supprimée.`],
          note: "Nous vous prions de nous excuser pour ce changement.",
        }),
      });
    }
  });
}

export async function envoyerRappelEvenement(i: Inscrit, e: Pick<Evenement, "titre" | "dateDebut" | "dateFin" | "lieu">, lienBillet?: string) {
  await envoyerCourriel({
    a: i.courriel,
    type: "evenement.rappel",
    sujet: `Rappel : ${e.titre}`,
    ...gabarit({
      titre: "À bientôt !",
      paragraphes: [
        `Bonjour ${i.prenom},`,
        `Petit rappel : vous participez à « ${e.titre} ».`,
        descriptionEvenement(e),
        ...(lienBillet ? ["Présentez le code QR de votre billet à l'entrée, imprimé ou sur votre téléphone."] : []),
      ],
      bouton: lienBillet ? { libelle: "Ouvrir mon billet", url: lienBillet } : { libelle: "Voir les détails", url: urlSite("/membres/evenements") },
    }),
  });
}

// ───────────────────────────── Annonces aux membres (préférences + désabonnement) ─────────────────────────────

export const TYPES_ANNONCE = {
  evenements: { champ: "notifEvenements", libelle: "les nouveaux événements" },
  actualites: { champ: "notifActualites", libelle: "les nouvelles actualités" },
  documents: { champ: "notifDocuments", libelle: "les nouveaux documents internes" },
} as const;
export type TypeAnnonce = keyof typeof TYPES_ANNONCE;

function signature(membreId: string, type: TypeAnnonce) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET n'est pas défini.");
  return createHmac("sha256", secret).update(`desabonnement:${membreId}:${type}`).digest("base64url");
}

export function verifierDesabonnement(membreId: string, type: string, sig: string): type is TypeAnnonce {
  if (!(type in TYPES_ANNONCE)) return false;
  const attendue = Buffer.from(signature(membreId, type as TypeAnnonce));
  const recue = Buffer.from(sig);
  return attendue.length === recue.length && timingSafeEqual(attendue, recue);
}

export function lienDesabonnement(membreId: string, type: TypeAnnonce) {
  const q = new URLSearchParams({ m: membreId, t: type, s: signature(membreId, type) });
  return { page: urlSite(`/desabonnement?${q}`), unClic: urlSite(`/api/desabonnement?${q}`) };
}

/** Annonce aux membres actifs qui l'acceptent (événement, actualité, document « Membres » ou public). */
export function notifierAnnonce(type: TypeAnnonce, a: { titre: string; resume: string; chemin: string }) {
  planifier(`annonce ${type}`, async () => {
    const membres = await prisma.membre.findMany({
      where: { statut: "ACTIF", [TYPES_ANNONCE[type].champ]: true, user: { doitChangerMotDePasse: false } },
      select: { id: true, prenom: true, user: { select: { email: true } } },
    });
    const sujets: Record<TypeAnnonce, string> = {
      evenements: `Nouvel événement : ${a.titre}`,
      actualites: `Actualité : ${a.titre}`,
      documents: `Nouveau document : ${a.titre}`,
    };
    for (const m of membres) {
      const lien = lienDesabonnement(m.id, type);
      await envoyerCourriel({
        a: m.user.email,
        type: `annonce.${type}`,
        sujet: sujets[type],
        ...gabarit({
          titre: a.titre,
          paragraphes: [`Bonjour ${m.prenom},`, a.resume],
          bouton: { libelle: "Lire la suite", url: urlSite(a.chemin) },
          note: `Vous recevez ce courriel en tant que membre de L'AURA. Pour ne plus recevoir ${TYPES_ANNONCE[type].libelle} par courriel : ${lien.page}`,
        }),
        // Désabonnement en un clic reconnu par les messageries (RFC 8058).
        entetes: { "List-Unsubscribe": `<${lien.unClic}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      });
      // Envoi progressif pour respecter les limites d'envoi de la messagerie.
      await new Promise((r) => setTimeout(r, 300));
    }
  });
}

// ───────────────────────────── Conseil et contact ─────────────────────────────

export function notifierPosteConseil(membreId: string, poste: PosteCA, nature: "attribue" | "termine") {
  planifier("poste du conseil", async () => {
    const m = await prisma.membre.findUnique({ where: { id: membreId }, select: { prenom: true, user: { select: { email: true } } } });
    if (!m) return;
    await envoyerCourriel({
      a: m.user.email,
      type: "conseil.poste",
      sujet: nature === "attribue" ? `Votre poste au conseil : ${LIBELLES_POSTE[poste]}` : "Fin de votre mandat au conseil — L'AURA",
      ...gabarit({
        titre: nature === "attribue" ? "Bienvenue au conseil d'administration" : "Fin de mandat",
        paragraphes:
          nature === "attribue"
            ? [
                `Bonjour ${m.prenom},`,
                `Vous occupez désormais le poste « ${LIBELLES_POSTE[poste]} » au sein de la structure de direction de L'AURA.`,
                "Votre nom n'apparaît sur la page publique « Notre conseil » qu'avec votre accord : vous pouvez le donner depuis « Mon compte ».",
              ]
            : [`Bonjour ${m.prenom},`, `Votre mandat « ${LIBELLES_POSTE[poste]} » est terminé. Merci pour votre engagement au service de L'AURA !`],
        bouton: { libelle: "Mon compte", url: urlSite("/membres/compte") },
      }),
    });
  });
}

export function notifierAccuseContact(nom: string, courriel: string, sujet: string) {
  planifier("accusé de contact", () =>
    envoyerCourriel({
      a: courriel,
      type: "contact.accuse",
      sujet: "Nous avons bien reçu votre message — L'AURA",
      ...gabarit({
        titre: "Message bien reçu",
        paragraphes: [`Bonjour ${nom},`, `Merci de nous avoir écrit au sujet de « ${sujet} ». L'équipe de L'AURA vous répondra dans les meilleurs délais.`],
        note: "Ceci est un accusé de réception automatique.",
      }),
      repondreA: courrielInterne() ?? undefined,
    }),
  );
}
