// Exports CSV réservés aux administrateurs : /api/administration/export/membres et /cotisations?annee=AAAA

import { LIBELLES_STATUT_MEMBRE } from "@/lib/adhesion";
import { sessionAvec } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { formaterMontant, LIBELLES_MODE_PAIEMENT } from "@/lib/cotisations";
import { CATEGORIES_COTISATION } from "@/lib/adhesion";
import { LIBELLES_ROLE } from "@/lib/permissions";
import { genererCsv, reponseCsv } from "@/lib/csv";
import { anneeCourante, versChampDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

const LIBELLES_STATUT_COTISATION = { PAYEE: "Payée", EN_ATTENTE: "En attente", EN_RETARD: "En retard" } as const;

export async function GET(request: Request, ctx: RouteContext<"/api/administration/export/[type]">) {
  const { type } = await ctx.params;
  const session = type === "membres" ? await sessionAvec("export.membres") : type === "cotisations" ? await sessionAvec("export.cotisations") : null;
  if (!session) {
    return new Response("Accès refusé.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const date = versChampDate(new Date());

  if (type === "membres") {
    const membres = await prisma.membre.findMany({
      orderBy: [{ nom: "asc" }, { prenom: "asc" }],
      include: { user: { select: { email: true, role: true } } },
    });
    const csv = genererCsv(
      ["Nom", "Prénom", "Courriel", "Téléphone", "Catégorie", "Statut", "Rôle", "Date d'adhésion"],
      membres.map((m) => [
        m.nom,
        m.prenom,
        m.user.email,
        m.telephone,
        m.categorie === "FONDATEUR" ? "Fondateur" : "Actif",
        LIBELLES_STATUT_MEMBRE[m.statut],
        LIBELLES_ROLE[m.user.role],
        versChampDate(m.dateAdhesion),
      ]),
    );
    await journaliser(session, "export.membres", undefined, { lignes: membres.length });
    return reponseCsv(`membres-aura-${date}.csv`, csv);
  }

  if (type === "cotisations") {
    const parametre = new URL(request.url).searchParams.get("annee");
    const annee = parametre ? Number(parametre) : anneeCourante();
    if (!Number.isInteger(annee) || annee < 2000 || annee > 2100) {
      return new Response("Année invalide.", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    const membres = await prisma.membre.findMany({
      orderBy: [{ nom: "asc" }, { prenom: "asc" }],
      include: { user: { select: { email: true } }, cotisations: { where: { annee } } },
    });
    const csv = genererCsv(
      ["Année", "Nom", "Prénom", "Courriel", "Statut du membre", "Catégorie", "Montant", "Statut de la cotisation", "Date de paiement", "Mode de paiement", "Référence", "N° de reçu"],
      membres.map((m) => {
        const c = m.cotisations[0];
        return [
          annee,
          m.nom,
          m.prenom,
          m.user.email,
          LIBELLES_STATUT_MEMBRE[m.statut],
          m.categorieCotisation ? CATEGORIES_COTISATION[m.categorieCotisation].libelle : "",
          c ? formaterMontant(c.montant) : "",
          c ? LIBELLES_STATUT_COTISATION[c.statut] : "Non enregistrée",
          c?.datePaiement ? versChampDate(c.datePaiement) : "",
          c?.modePaiement ? LIBELLES_MODE_PAIEMENT[c.modePaiement] : "",
          c?.reference ?? "",
          c?.statut === "PAYEE" ? (c.numeroRecu ?? "") : "",
        ];
      }),
    );
    await journaliser(session, "export.cotisations", undefined, { annee, lignes: membres.length });
    return reponseCsv(`cotisations-${annee}-aura-${date}.csv`, csv);
  }

  return new Response("Export inconnu.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
