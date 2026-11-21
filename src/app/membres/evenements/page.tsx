import { redirect } from "next/navigation";
import { EtatVide, Pastille } from "@/components/admin/ui";
import { CarteEvenement } from "@/components/contenu/carte-evenement";
import { sessionMembre, visibilitesAutorisees } from "@/lib/autorisation";
import { analyserDate, versChampDate } from "@/lib/dates";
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
      include: { _count: { select: { inscriptions: true } }, inscriptions: { where: { membre: { userId: session.user.id } }, select: { id: true } } },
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
        <div className="mt-6">
          {aVenir.map((e) => (
            <div key={e.id}>
              {e.visibilite !== "PUBLIC" && (
                <div className="mb-2">
                  <Pastille couleur={e.visibilite === "ADMIN" ? "rouge" : "vert"}>
                    {e.visibilite === "ADMIN" ? "Équipe" : "Réservé aux membres"}
                  </Pastille>
                </div>
              )}
              <CarteEvenement evenement={e} />
              <div className="-mt-4 mb-8">
                <BoutonParticipation evenementId={e.id} inscrit={e.inscriptions.length > 0} participants={e._count.inscriptions} />
              </div>
            </div>
          ))}
        </div>
      )}

      {passes.length > 0 && (
        <>
          <h2 className="mt-12 font-semibold text-aura-navy">Récemment passés</h2>
          <div className="mt-6">
            {passes.map((e) => (
              <CarteEvenement key={e.id} evenement={e} passe compacte />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
