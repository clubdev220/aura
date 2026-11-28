import Link from "next/link";
import { redirect } from "next/navigation";
import { EtatVide, Pastille } from "@/components/admin/ui";
import { CarteEvenement } from "@/components/contenu/carte-evenement";
import { sessionMembre, visibilitesAutorisees } from "@/lib/autorisation";
import { analyserDate, versChampDate } from "@/lib/dates";
import { ouvertAuxMembres } from "@/lib/evenements";
import { prisma } from "@/lib/prisma";
import { BoutonParticipation } from "./bouton-participation";

export default async function EvenementsMembresPage() {
  const session = await sessionMembre();
  if (!session) redirect("/connexion?callbackUrl=/membres/evenements");

  const maintenant = new Date();
  // Un événement sans heure de fin reste d'actualité toute la journée québécoise de son début.
  const debutJournee = analyserDate(versChampDate(maintenant)) ?? maintenant;
  const visibilites = visibilitesAutorisees(session);
  const [aVenir, passes] = await Promise.all([
    prisma.evenement.findMany({
      where: {
        visibilite: { in: visibilites },
        OR: [{ dateFin: { gte: maintenant } }, { dateFin: null, dateDebut: { gte: debutJournee } }],
      },
      orderBy: { dateDebut: "asc" },
      include: {
        _count: {
          select: { formules: { where: { actif: true } }, inscriptionsPubliques: { where: { statut: { not: "ANNULEE" } } } },
        },
        inscriptionsPubliques: {
          where: { membre: { userId: session.user.id }, statut: { not: "ANNULEE" } },
          select: { code: true, statut: true, placesHorsFormule: true },
        },
      },
    }),
    prisma.evenement.findMany({
      where: {
        visibilite: { in: visibilites },
        OR: [{ dateFin: { lt: maintenant } }, { dateFin: null, dateDebut: { lt: debutJournee } }],
      },
      orderBy: { dateDebut: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Événements</h1>
      <p className="mt-1 text-sm text-black/60">Tous les événements, y compris ceux réservés aux membres.</p>

      <h2 className="mt-8 font-semibold text-aura-navy">À venir</h2>
      {aVenir.length === 0 ? (
        <EtatVide titre="Aucun événement à venir." />
      ) : (
        <div className="mt-6 space-y-6">
          {aVenir.map((e) => (
            <div key={e.id}>
              {e.visibilite !== "PUBLIC" && (
                <div className="mb-2">
                  <Pastille couleur={e.visibilite === "ADMIN" ? "rouge" : "vert"}>
                    {e.visibilite === "ADMIN" ? "Équipe" : "Réservé aux membres"}
                  </Pastille>
                </div>
              )}
              <CarteEvenement
                evenement={e}
                action={
                  e.inscriptionsPubliques[0]?.placesHorsFormule ? (
                    <BoutonParticipation
                      evenementId={e.id}
                      inscrit
                      participants={e._count.inscriptionsPubliques}
                      lienBillet={`/evenements/${e.id}/billet/${e.inscriptionsPubliques[0].code}`}
                    />
                  ) : e.inscriptionsPubliques.length > 0 ? (
                    <p className="flex flex-wrap items-center gap-2 text-sm text-black/70">
                      <Pastille couleur={e.inscriptionsPubliques[0].statut === "PAYEE" ? "vert" : "or"}>
                        {e.inscriptionsPubliques[0].statut === "PAYEE" ? "Vous êtes inscrit(e)" : "Inscription en attente de paiement"}
                      </Pastille>{" "}
                      <Link
                        href={`/evenements/${e.id}/billet/${e.inscriptionsPubliques[0].code}`}
                        className="font-medium text-aura-navy underline underline-offset-2"
                      >
                        {e.inscriptionsPubliques[0].statut === "PAYEE" ? "Voir mon billet" : "Voir ma réservation"}
                      </Link>
                    </p>
                  ) : !ouvertAuxMembres(e.modeInscription) ? (
                    e.modeInscription === "PUBLIC" ? (
                      <Link href={`/evenements/${e.id}#inscription`} className="text-sm font-medium text-aura-navy underline underline-offset-2">
                        S&rsquo;inscrire sur la page de l&rsquo;événement
                      </Link>
                    ) : null
                  ) : e._count.formules > 0 ? (
                    <Link
                      href={`/evenements/${e.id}#inscription`}
                      className="inline-flex items-center rounded-full bg-aura-navy px-5 py-2 text-sm font-semibold text-white hover:opacity-90"
                    >
                      Réserver ma place
                    </Link>
                  ) : (
                    <BoutonParticipation evenementId={e.id} inscrit={false} participants={e._count.inscriptionsPubliques} />
                  )
                }
              />
            </div>
          ))}
        </div>
      )}

      {passes.length > 0 && (
        <>
          <h2 className="mt-12 font-semibold text-aura-navy">Récemment passés</h2>
          <div className="mt-6 space-y-4">
            {passes.map((e) => (
              <CarteEvenement key={e.id} evenement={e} passe compacte />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
