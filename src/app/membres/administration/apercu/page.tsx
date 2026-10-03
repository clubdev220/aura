import Link from "next/link";
import { AccesRefuse, EnTeteAdmin } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { aPermission } from "@/lib/permissions";
import { anneeCourante } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { marquerRetards } from "@/lib/cotisations";

function Indicateur({ libelle, valeur, detail, accent }: { libelle: string; valeur: string | number; detail?: string; accent: string }) {
  return (
    <div className={`border-t-4 ${accent} bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-black/60">{libelle}</p>
      <p className="font-display mt-2 text-3xl font-bold text-aura-navy">{valeur}</p>
      {detail && <p className="mt-1 text-xs text-black/50">{detail}</p>}
    </div>
  );
}

export default async function ApercuAdminPage() {
  const session = await sessionAvec("apercu.voir");
  if (!session) return <AccesRefuse />;
  const peut = (p: Parameters<typeof aPermission>[1]) => aPermission(session.user.role, p);
  await marquerRetards();
  const annee = anneeCourante();
  const maintenant = new Date();

  const [actifs, total, parStatut, totalPaye, evenementsAVenir, brouillons, documents, actifsSansCotisation, demandesEnAttente] = await Promise.all([
    prisma.membre.count({ where: { statut: "ACTIF" } }),
    prisma.membre.count(),
    prisma.cotisation.groupBy({ by: ["statut"], where: { annee }, _count: { _all: true } }),
    prisma.cotisation.aggregate({ where: { annee, statut: "PAYEE" }, _sum: { montant: true } }),
    prisma.evenement.count({ where: { dateDebut: { gte: maintenant } } }),
    prisma.article.count({ where: { statut: "BROUILLON" } }),
    prisma.document.count(),
    prisma.membre.count({ where: { statut: "ACTIF", cotisations: { none: { annee } } } }),
    prisma.demandeAdhesion.count({ where: { statut: "EN_ATTENTE" } }),
  ]);

  const nb = (statut: string) => parStatut.find((s) => s.statut === statut)?._count._all ?? 0;
  const payees = nb("PAYEE");
  const enAttente = nb("EN_ATTENTE");
  const enRetard = nb("EN_RETARD");
  const montant = totalPaye._sum.montant ? Number(totalPaye._sum.montant).toLocaleString("fr-CA", { style: "currency", currency: "CAD" }) : "0,00 $";

  return (
    <div>
      <EnTeteAdmin titre="Vue d'ensemble" description={`Indicateurs clés de l'association pour l'année ${annee}.`} />

      {peut("adhesions.valider") && demandesEnAttente > 0 && (
        <Link
          href="/membres/administration/adhesions"
          className="mt-6 block border-l-4 border-aura-gold bg-aura-gold/10 px-4 py-3 text-sm text-aura-navy hover:bg-aura-gold/20"
        >
          <strong>{demandesEnAttente}</strong> demande(s) d&rsquo;adhésion en attente de décision →
        </Link>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Indicateur libelle="Membres actifs" valeur={actifs} detail={`${total} membre(s) au total`} accent="border-aura-navy" />
        <Indicateur libelle={`Cotisations payées ${annee}`} valeur={payees} detail={`${montant} encaissés`} accent="border-aura-green" />
        <Indicateur
          libelle={`En attente ${annee}`}
          valeur={enAttente + enRetard}
          detail={`${enRetard} en retard · ${actifsSansCotisation} membre(s) actif(s) sans cotisation enregistrée`}
          accent="border-aura-gold"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Link href="/membres/administration/evenements" className="border border-black/10 p-4 text-sm hover:border-aura-navy">
          <span className="font-semibold text-aura-navy">{evenementsAVenir}</span> événement(s) à venir
        </Link>
        <Link href="/membres/administration/actualites" className="border border-black/10 p-4 text-sm hover:border-aura-navy">
          <span className="font-semibold text-aura-navy">{brouillons}</span> actualité(s) en brouillon
        </Link>
        <Link href="/membres/administration/documents" className="border border-black/10 p-4 text-sm hover:border-aura-navy">
          <span className="font-semibold text-aura-navy">{documents}</span> document(s) interne(s)
        </Link>
      </div>

      <section className="mt-10 rounded-lg border border-black/10 p-5">
        <h2 className="font-semibold text-aura-navy">Exports CSV</h2>
        <p className="mt-1 text-sm text-black/60">Fichiers compatibles Excel (séparateur point-virgule, UTF-8). Ils contiennent des données personnelles : conservez-les en lieu sûr.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {peut("export.membres") && (
            // eslint-disable-next-line @next/next/no-html-link-for-pages -- téléchargement de fichier, pas une page
            <a href="/api/administration/export/membres" className="rounded-md border border-aura-navy px-4 py-2 text-sm font-semibold text-aura-navy hover:bg-aura-navy hover:text-white">
              Liste des membres
            </a>
          )}
          {peut("export.cotisations") && (
          <a
            href={`/api/administration/export/cotisations?annee=${annee}`}
            className="rounded-md border border-aura-navy px-4 py-2 text-sm font-semibold text-aura-navy hover:bg-aura-navy hover:text-white"
          >
            Cotisations {annee}
          </a>
          )}
          {peut("cotisations.gerer") && (
          <Link href="/membres/administration/cotisations" className="px-2 py-2 text-sm text-black/60 underline hover:text-aura-navy">
            Autres années…
          </Link>
          )}
        </div>
      </section>
    </div>
  );
}
