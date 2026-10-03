import { LIBELLES_STATUT_MEMBRE } from "@/lib/adhesion";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { filtreMandatActif } from "@/lib/conseil";
import { LIBELLES_POSTE } from "@/lib/contenu";
import { formaterDate, formaterDateHeure } from "@/lib/dates";
import { estEquipe } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formaterMontant, marquerRetards } from "@/lib/cotisations";

export default async function TableauDeBordPage() {
  const session = await auth();
  await marquerRetards();
  const membre = await prisma.membre.findUnique({
    where: { userId: session!.user.id },
    include: { rolesCA: { where: filtreMandatActif(new Date()) }, cotisations: { orderBy: { annee: "desc" } } },
  });

  // Étape 4 : dernières actualités et prochains événements visibles par les membres.
  const visibilites = estEquipe(session!.user.role) ? ["PUBLIC", "MEMBRES", "ADMIN"] as const : ["PUBLIC", "MEMBRES"] as const;
  const maintenant = new Date();
  const [actualites, evenements] = await Promise.all([
    prisma.article.findMany({
      where: { statut: "PUBLIE", visibilite: { in: [...visibilites] } },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
    prisma.evenement.findMany({
      where: { visibilite: { in: [...visibilites] }, OR: [{ dateFin: { gte: maintenant } }, { dateFin: null, dateDebut: { gte: maintenant } }] },
      orderBy: { dateDebut: "asc" },
      take: 3,
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Tableau de bord</h1>

      {!membre ? (
        <p className="mt-6 text-black/60">
          Aucun profil de membre n&rsquo;est encore associé à ce compte. Contactez un administrateur.
        </p>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-black/10 p-5">
            <p className="text-sm text-black/60">Membre</p>
            <p className="mt-1 text-lg font-semibold text-aura-navy">
              {membre.prenom} {membre.nom}
            </p>
            <p className="mt-1 text-sm text-black/60">
              Catégorie : {membre.categorie === "FONDATEUR" ? "Fondateur" : "Actif"} · Statut :{" "}
              {LIBELLES_STATUT_MEMBRE[membre.statut]}
            </p>
            {membre.rolesCA.length > 0 && (
              <p className="mt-2 text-sm text-black/60">
                Poste(s) au C.A. : {membre.rolesCA.map((r) => LIBELLES_POSTE[r.poste]).join(", ")}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-black/10 p-5">
            <p className="text-sm text-black/60">Cotisations</p>
            {membre.cotisations.length === 0 ? (
              <p className="mt-2 text-sm text-black/60">Aucune cotisation enregistrée.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {membre.cotisations.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span>
                      {c.annee} · {formaterMontant(c.montant)}
                      {c.statut === "PAYEE" && c.numeroRecu && (
                         
                        <a href={`/api/cotisations/${c.id}/recu`} className="ml-2 text-xs font-semibold text-aura-navy underline">
                          Reçu (PDF)
                        </a>
                      )}
                    </span>
                    <span
                      className={
                        c.statut === "PAYEE"
                          ? "text-aura-green"
                          : c.statut === "EN_RETARD"
                            ? "text-aura-red"
                            : "text-aura-gold"
                      }
                    >
                      {c.statut === "PAYEE" ? "Payée" : c.statut === "EN_RETARD" ? "En retard" : "En attente"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section className="rounded-lg border border-black/10 p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm text-black/60">Dernières actualités</h2>
            <Link href="/membres/actualites" className="text-xs text-aura-navy underline">
              Tout voir
            </Link>
          </div>
          {actualites.length === 0 ? (
            <p className="mt-2 text-sm text-black/60">Aucune actualité pour le moment.</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {actualites.map((a) => (
                <li key={a.id}>
                  <Link href={`/actualites/${a.slug ?? a.id}`} className="font-medium text-aura-navy hover:text-aura-red">
                    {a.titre}
                  </Link>
                  <p className="text-xs text-black/50">
                    {formaterDate(a.publishedAt)}
                    {a.visibilite === "MEMBRES" && <span className="ml-2 font-semibold text-aura-green">Membres</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-lg border border-black/10 p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm text-black/60">Prochains événements</h2>
            <Link href="/membres/evenements" className="text-xs text-aura-navy underline">
              Tout voir
            </Link>
          </div>
          {evenements.length === 0 ? (
            <p className="mt-2 text-sm text-black/60">Aucun événement à venir.</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {evenements.map((e) => (
                <li key={e.id}>
                  <p className="font-medium text-aura-navy">{e.titre}</p>
                  <p className="text-xs text-black/50">
                    {formaterDateHeure(e.dateDebut)}
                    {e.lieu ? ` · ${e.lieu}` : ""}
                    {e.visibilite === "MEMBRES" && <span className="ml-2 font-semibold text-aura-green">Membres</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
