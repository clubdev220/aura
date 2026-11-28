import Link from "next/link";
import { AccesRefuse, EnTeteAdmin, EtatVide, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { formaterDateHeure } from "@/lib/dates";
import { estTermine, formaterMontant, LIBELLES_MODE_INSCRIPTION } from "@/lib/evenements";
import { personnesDe } from "@/lib/inscriptions";
import { prisma } from "@/lib/prisma";

export default async function InscriptionsEvenementsPage() {
  if (!(await sessionAvec("evenements.inscriptions"))) return <AccesRefuse />;

  const evenements = await prisma.evenement.findMany({
    where: { OR: [{ modeInscription: { not: "AUCUNE" } }, { inscriptionsPubliques: { some: {} } }] },
    orderBy: { dateDebut: "desc" },
    select: {
      id: true,
      titre: true,
      dateDebut: true,
      dateFin: true,
      lieu: true,
      capacite: true,
      modeInscription: true,
      inscriptionsPubliques: {
        select: { statut: true, montantTotal: true, placesHorsFormule: true, utiliseeLe: true, lignes: { select: { personnes: true } } },
      },
    },
  });
  const maintenant = new Date();

  const lignes = evenements.map((e) => {
    const actives = e.inscriptionsPubliques.filter((i) => i.statut !== "ANNULEE");
    const personnes = actives.reduce((n, i) => n + personnesDe(i), 0);
    const presents = actives.filter((i) => i.utiliseeLe).reduce((n, i) => n + personnesDe(i), 0);
    const somme = (statut: "PAYEE" | "EN_ATTENTE") =>
      actives.filter((i) => i.statut === statut).reduce((n, i) => n + Number(i.montantTotal), 0);
    return {
      ...e,
      passe: estTermine(e, maintenant),
      inscriptions: actives.length,
      presents,
      personnes,
      enAttente: actives.filter((i) => i.statut === "EN_ATTENTE").length,
      encaisse: somme("PAYEE"),
      attendu: somme("EN_ATTENTE"),
    };
  });
  const aTraiter = lignes.reduce((n, e) => n + e.enAttente, 0);

  return (
    <div>
      <EnTeteAdmin
        titre="Inscriptions aux événements"
        description="Suivez les inscriptions, contactez les participants, confirmez les paiements Interac et envoyez les billets."
      />
      {aTraiter > 0 && (
        <p className="mt-4 rounded-md border border-aura-gold/40 bg-aura-gold/10 px-4 py-3 text-sm text-aura-navy">
          {aTraiter} inscription(s) en attente de paiement à traiter.
        </p>
      )}

      {lignes.length === 0 ? (
        <EtatVide titre="Aucun événement ouvert aux inscriptions." />
      ) : (
        <ul className="mt-6 divide-y divide-black/10 border-y border-black/10">
          {lignes.map((e) => (
            <li key={e.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {e.passe ? <Pastille couleur="gris">Passé</Pastille> : <Pastille couleur="vert">À venir</Pastille>}
                  <Pastille couleur="navy">{LIBELLES_MODE_INSCRIPTION[e.modeInscription]}</Pastille>
                  {e.enAttente > 0 && <Pastille couleur="or">{e.enAttente} paiement(s) en attente</Pastille>}
                </div>
                <p className="mt-1 truncate font-semibold text-aura-navy">{e.titre}</p>
                <p className="text-xs text-black/55">
                  {formaterDateHeure(e.dateDebut)}
                  {e.lieu ? ` · ${e.lieu}` : ""} · {e.inscriptions} inscription(s) · {e.personnes}
                  {e.capacite ? ` / ${e.capacite}` : ""} personne(s) · encaissé {formaterMontant(e.encaisse)}
                  {e.attendu > 0 ? ` · en attente ${formaterMontant(e.attendu)}` : ""}
                  {e.presents > 0 ? ` · ${e.presents} présent(s)` : ""}
                </p>
              </div>
              <div className="flex shrink-0 gap-4">
                {!e.passe && (
                  <Link
                    href={`/membres/administration/inscriptions/${e.id}/accueil`}
                    className="text-sm font-semibold text-aura-navy underline underline-offset-2 hover:text-aura-red"
                  >
                    Accueil (scan)
                  </Link>
                )}
                <Link
                  href={`/membres/administration/inscriptions/${e.id}`}
                  className="text-sm font-medium text-aura-navy underline underline-offset-2 hover:text-aura-red"
                >
                  Voir les inscriptions
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
