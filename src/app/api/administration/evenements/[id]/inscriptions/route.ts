// Export CSV des inscriptions à un événement (trésorerie, communication, administration).

import { sessionAvec } from "@/lib/autorisation";
import { LIBELLES_STATUT_BILLET } from "@/lib/billets";
import { genererCsv, reponseCsv } from "@/lib/csv";
import { versChampDate, versChampDateHeure } from "@/lib/dates";
import { LIBELLES_TARIF } from "@/lib/evenements";
import { journaliser } from "@/lib/journal";
import { personnesDe } from "@/lib/inscriptions";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, ctx: RouteContext<"/api/administration/evenements/[id]/inscriptions">) {
  const session = await sessionAvec("evenements.inscriptions");
  if (!session) return new Response("Accès refusé.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });

  const { id } = await ctx.params;
  const evenement = await prisma.evenement.findUnique({
    where: { id },
    select: {
      id: true,
      titre: true,
      inscriptionsPubliques: {
        orderBy: { createdAt: "asc" },
        include: {
          lignes: { include: { formule: { select: { libelle: true } } } },
          valideePar: { select: { email: true, membre: { select: { prenom: true, nom: true } } } },
        },
      },
    },
  });
  if (!evenement) return new Response("Événement introuvable.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });

  const lignes = [
    ...evenement.inscriptionsPubliques.map((i) => [
      i.nom,
      i.prenom,
      i.courriel,
      i.telephone,
      LIBELLES_TARIF[i.tarif],
      [...i.lignes.map((l) => `${l.quantite} × ${l.formule.libelle}`), ...(i.placesHorsFormule > 0 ? ["Participation membre"] : [])].join(" ; "),
      personnesDe(i),
      Number(i.montantTotal).toFixed(2).replace(".", ","),
      LIBELLES_STATUT_BILLET[i.statut],
      i.payeeLe ? versChampDate(i.payeeLe) : "",
      i.notePaiement,
      i.statut === "ANNULEE" ? "" : i.utiliseeLe ? "Présent" : "Absent",
      i.utiliseeLe ? versChampDateHeure(i.utiliseeLe).replace("T", " ") : "",
      i.valideePar ? (i.valideePar.membre ? `${i.valideePar.membre.prenom} ${i.valideePar.membre.nom}` : i.valideePar.email) : "",
      i.code,
      versChampDate(i.createdAt),
      i.message,
    ]),
  ];

  const csv = genererCsv(
    ["Nom", "Prénom", "Courriel", "Téléphone", "Tarif", "Formules", "Personnes", "Montant ($)", "Statut", "Payée le", "Référence du paiement", "Présence", "Arrivée", "Validée par", "Code", "Inscrit le", "Message"],
    lignes,
  );
  await journaliser(session, "export.inscriptions", { type: "evenement", id: evenement.id, libelle: evenement.titre }, { lignes: lignes.length });
  return reponseCsv(`inscriptions-${versChampDate(new Date())}.csv`, csv);
}
