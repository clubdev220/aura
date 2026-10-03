// Exports CSV réservés aux administrateurs : /api/administration/export/membres et /cotisations?annee=AAAA

import { sessionAdmin } from "@/lib/autorisation";
import { genererCsv, reponseCsv } from "@/lib/csv";
import { anneeCourante, versChampDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

const LIBELLES_STATUT_COTISATION = { PAYEE: "Payée", EN_ATTENTE: "En attente", EN_RETARD: "En retard" } as const;

export async function GET(request: Request, ctx: RouteContext<"/api/administration/export/[type]">) {
  if (!(await sessionAdmin())) {
    return new Response("Accès réservé aux administrateurs.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const { type } = await ctx.params;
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
        m.statut === "ACTIF" ? "Actif" : "Inactif",
        m.user.role === "ADMIN" ? "Administrateur" : "Membre",
        versChampDate(m.dateAdhesion),
      ]),
    );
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
      ["Année", "Nom", "Prénom", "Courriel", "Statut du membre", "Montant", "Statut de la cotisation", "Date de paiement"],
      membres.map((m) => {
        const c = m.cotisations[0];
        return [
          annee,
          m.nom,
          m.prenom,
          m.user.email,
          m.statut === "ACTIF" ? "Actif" : "Inactif",
          c ? c.montant.toFixed(2).replace(".", ",") : "",
          c ? LIBELLES_STATUT_COTISATION[c.statut] : "Non enregistrée",
          c?.datePaiement ? versChampDate(c.datePaiement) : "",
        ];
      }),
    );
    return reponseCsv(`cotisations-${annee}-aura-${date}.csv`, csv);
  }

  return new Response("Export inconnu.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
