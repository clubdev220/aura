// Journal des actions d'administration : qui a fait quoi, sur quoi, et quand.
// L'écriture ne doit jamais faire échouer l'action journalisée : les erreurs sont seulement consignées.

import type { Session } from "next-auth";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const LIBELLES_ACTION = {
  "membre.cree": "Membre créé",
  "membre.modifie": "Fiche membre modifiée",
  "membre.statut": "Statut d'un membre changé",
  "membre.role": "Rôle d'un membre changé",
  "membre.supprime": "Membre supprimé",
  "membre.invitation": "Lien d'accès généré",
  "adhesion.acceptee": "Demande d'adhésion acceptée",
  "adhesion.refusee": "Demande d'adhésion refusée",
  "parametre.modifie": "Paramètre modifié",
  "cotisation.enregistree": "Cotisation enregistrée",
  "cotisation.generees": "Cotisations de l'année générées",
  "article.cree": "Actualité créée",
  "article.modifie": "Actualité modifiée",
  "article.supprime": "Actualité supprimée",
  "evenement.cree": "Événement créé",
  "evenement.modifie": "Événement modifié",
  "evenement.supprime": "Événement supprimé",
  "evenement.inscription.payee": "Paiement d'une inscription confirmé",
  "evenement.inscription.annulee": "Inscription à un événement annulée",
  "evenement.billet.utilise": "Billet d'événement validé",
  "evenement.inscription.ajoutee": "Inscription à un événement ajoutée par l'équipe",
  "evenement.billet.renvoye": "Billet d'événement renvoyé",
  "evenement.paiement.porte": "Paiement encaissé à l'entrée",
  "export.inscriptions": "Export des inscriptions à un événement",
  "document.televerse": "Document téléversé",
  "document.modifie": "Document modifié",
  "document.supprime": "Document supprimé",
  "conseil.attribue": "Poste du conseil attribué",
  "conseil.modifie": "Mandat modifié",
  "conseil.termine": "Mandat terminé",
  "conseil.retire": "Poste du conseil retiré",
  "export.membres": "Export de la liste des membres",
  "export.cotisations": "Export des cotisations",
} as const;

export type CodeAction = keyof typeof LIBELLES_ACTION;

/** Familles d'actions proposées comme filtre sur la page du journal. */
export const FAMILLES_ACTION: Record<string, string> = {
  membre: "Membres",
  adhesion: "Adhésions",
  cotisation: "Cotisations",
  article: "Actualités",
  evenement: "Événements",
  document: "Documents",
  conseil: "Conseil",
  export: "Exports",
  parametre: "Paramètres",
};

type Cible = { type: string; id?: string | null; libelle?: string | null };

export async function journaliser(
  session: Session,
  action: CodeAction,
  cible?: Cible,
  details?: Record<string, string | number | boolean | null>,
): Promise<void> {
  try {
    const auteur = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { email: true, membre: { select: { prenom: true, nom: true } } },
    });
    const auteurNom = auteur?.membre ? `${auteur.membre.prenom} ${auteur.membre.nom}` : (auteur?.email ?? "Compte supprimé");
    await prisma.journalAction.create({
      data: {
        auteurId: session.user.id,
        auteurNom,
        action,
        cibleType: cible?.type ?? null,
        cibleId: cible?.id ?? null,
        cibleLibelle: cible?.libelle?.slice(0, 200) ?? null,
        details: (details ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (erreur) {
    console.error(`Journal : impossible d'enregistrer l'action ${action}`, erreur);
  }
}
