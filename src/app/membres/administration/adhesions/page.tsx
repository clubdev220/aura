import Link from "next/link";
import { AccesRefuse, EnTeteAdmin, EtatVide, Pastille } from "@/components/admin/ui";
import { CATEGORIES_COTISATION, LIBELLES_STATUT_DEMANDE } from "@/lib/adhesion";
import { sessionAvec } from "@/lib/autorisation";
import { formaterDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import type { StatutDemande } from "@/generated/prisma/client";

const ONGLETS: StatutDemande[] = ["EN_ATTENTE", "ACCEPTEE", "REFUSEE"];

export default async function AdhesionsPage({ searchParams }: PageProps<"/membres/administration/adhesions">) {
  if (!(await sessionAvec("adhesions.valider"))) return <AccesRefuse />;
  const { statut: brut } = await searchParams;
  const statut = ONGLETS.find((s) => s === brut) ?? "EN_ATTENTE";

  const [demandes, compteurs] = await Promise.all([
    prisma.demandeAdhesion.findMany({
      where: { statut },
      orderBy: { createdAt: statut === "EN_ATTENTE" ? "asc" : "desc" },
      select: { id: true, prenom: true, nom: true, ville: true, pays: true, categorieCotisation: true, createdAt: true, traiteeLe: true, compteExistant: true },
    }),
    prisma.demandeAdhesion.groupBy({ by: ["statut"], _count: { _all: true } }),
  ]);
  const nb = (s: StatutDemande) => compteurs.find((c) => c.statut === s)?._count._all ?? 0;

  return (
    <div>
      <EnTeteAdmin
        titre="Demandes d'adhésion"
        description="Demandes reçues par le formulaire public « Devenir membre ». L'admission est décidée par le conseil d'administration."
      />

      <nav aria-label="Statut des demandes" className="mt-6 flex flex-wrap gap-2 text-sm">
        {ONGLETS.map((s) => (
          <Link
            key={s}
            href={`/membres/administration/adhesions${s === "EN_ATTENTE" ? "" : `?statut=${s}`}`}
            aria-current={s === statut ? "page" : undefined}
            className={`rounded-md border px-3 py-1.5 ${s === statut ? "border-aura-navy bg-aura-navy text-white" : "border-black/15 text-aura-navy hover:border-aura-navy"}`}
          >
            {LIBELLES_STATUT_DEMANDE[s]} ({nb(s)})
          </Link>
        ))}
      </nav>

      {demandes.length === 0 ? (
        <EtatVide titre={statut === "EN_ATTENTE" ? "Aucune demande en attente." : "Aucune demande dans cette catégorie."} />
      ) : (
        <ul className="mt-6 divide-y divide-black/10 rounded-lg border border-black/10">
          {demandes.map((d) => (
            <li key={d.id}>
              <Link href={`/membres/administration/adhesions/${d.id}`} className="flex flex-col gap-1 px-5 py-4 hover:bg-black/[.02] sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="font-semibold text-aura-navy">
                    {d.prenom} {d.nom}
                  </span>
                  <span className="ml-2 text-sm text-black/60">
                    {d.ville}, {d.pays}
                  </span>
                  {d.compteExistant && (
                    <span className="ml-2">
                      <Pastille couleur="rouge">Courriel déjà membre</Pastille>
                    </span>
                  )}
                </span>
                <span className="flex flex-wrap items-center gap-3 text-sm text-black/60">
                  <Pastille couleur="navy">{CATEGORIES_COTISATION[d.categorieCotisation].libelle}</Pastille>
                  {statut === "EN_ATTENTE" ? `Reçue le ${formaterDate(d.createdAt)}` : d.traiteeLe ? `Traitée le ${formaterDate(d.traiteeLe)}` : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
