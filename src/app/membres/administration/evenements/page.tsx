import Link from "next/link";
import { AccesRefuse, EnTeteAdmin, EtatVide, MessageFlash, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { LIBELLES_VISIBILITE } from "@/lib/contenu";
import { formaterDateHeure } from "@/lib/dates";
import { LIBELLES_MODE_INSCRIPTION } from "@/lib/evenements";
import { prisma } from "@/lib/prisma";

export default async function AdminEvenementsPage({ searchParams }: PageProps<"/membres/administration/evenements">) {
  if (!(await sessionAvec("evenements.gerer"))) return <AccesRefuse />;
  const { message } = await searchParams;

  const evenements = await prisma.evenement.findMany({
    orderBy: { dateDebut: "desc" },
    include: {
      _count: {
        select: { inscriptions: true, inscriptionsPubliques: { where: { statut: { not: "ANNULEE" } } } },
      },
    },
  });
  const maintenant = new Date();

  return (
    <div>
      <EnTeteAdmin
        titre="Événements"
        description="Planifiez les activités de l'association et reliez-les au plan d'action."
        action={{ href: "/membres/administration/evenements/nouveau", libelle: "Nouvel événement" }}
      />
      <MessageFlash code={message} />

      {evenements.length === 0 ? (
        <EtatVide titre="Aucun événement planifié.">
          <Link href="/membres/administration/evenements/nouveau" className="text-aura-navy underline">
            Créer un premier événement
          </Link>
        </EtatVide>
      ) : (
        <ul className="mt-6 divide-y divide-black/10 border-y border-black/10">
          {evenements.map((e) => {
            const passe = (e.dateFin ?? e.dateDebut) < maintenant;
            return (
              <li key={e.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {passe ? <Pastille couleur="gris">Passé</Pastille> : <Pastille couleur="vert">À venir</Pastille>}
                    <Pastille couleur={e.visibilite === "PUBLIC" ? "navy" : "gris"}>{LIBELLES_VISIBILITE[e.visibilite]}</Pastille>
                    {e.anneePlan && <Pastille couleur="or">Plan · année {e.anneePlan}</Pastille>}
                    {e.modeInscription !== "AUCUNE" && (
                      <Pastille couleur="navy">{LIBELLES_MODE_INSCRIPTION[e.modeInscription]}</Pastille>
                    )}
                  </div>
                  <p className="mt-1 truncate font-semibold text-aura-navy">{e.titre}</p>
                  <p className="text-xs text-black/50">
                    {formaterDateHeure(e.dateDebut)}
                    {e.lieu ? ` · ${e.lieu}` : ""}
                    {` · ${e._count.inscriptions + e._count.inscriptionsPubliques} inscription(s)`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-4">
                  <Link
                    href={`/membres/administration/inscriptions/${e.id}`}
                    className="text-sm font-medium text-aura-navy underline underline-offset-2 hover:text-aura-red"
                  >
                    Inscriptions
                  </Link>
                  <Link
                    href={`/membres/administration/evenements/${e.id}`}
                    className="text-sm font-medium text-aura-navy underline underline-offset-2 hover:text-aura-red"
                  >
                    Modifier
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
