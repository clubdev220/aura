import { notFound } from "next/navigation";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, LienRetour } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { prisma } from "@/lib/prisma";
import { formaterDate } from "@/lib/dates";
import { supprimerEvenementAction } from "../actions";
import { FormulaireEvenement } from "../formulaire-evenement";

export default async function ModifierEvenementPage({ params }: PageProps<"/membres/administration/evenements/[id]">) {
  if (!(await sessionAvec("evenements.gerer"))) return <AccesRefuse />;
  const { id } = await params;
  const evenement = await prisma.evenement.findUnique({
    where: { id },
    include: {
      inscriptions: {
        orderBy: { createdAt: "asc" },
        include: { membre: { select: { prenom: true, nom: true, telephone: true, user: { select: { email: true } } } } },
      },
    },
  });
  if (!evenement) notFound();

  return (
    <div>
      <LienRetour href="/membres/administration/evenements" libelle="Tous les événements" />
      <h1 className="mt-2 text-2xl font-bold text-aura-navy">Modifier l&rsquo;événement</h1>
      <FormulaireEvenement evenement={evenement} />

      <section className="mt-10 rounded-lg border border-black/10 p-5">
        <h2 className="font-semibold text-aura-navy">Participants inscrits ({evenement.inscriptions.length})</h2>
        {evenement.inscriptions.length === 0 ? (
          <p className="mt-2 text-sm text-black/60">Aucun membre inscrit pour le moment.</p>
        ) : (
          <ul className="mt-3 divide-y divide-black/5 text-sm">
            {evenement.inscriptions.map((i) => (
              <li key={i.id} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between">
                <span className="font-medium text-aura-navy">
                  {i.membre.prenom} {i.membre.nom}
                </span>
                <span className="text-black/60">
                  {i.membre.user.email}
                  {i.membre.telephone ? ` · ${i.membre.telephone}` : ""} · inscrit le {formaterDate(i.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 rounded-lg border border-aura-red/30 p-5">
        <h2 className="font-semibold text-aura-red">Supprimer cet événement</h2>
        <p className="mt-1 text-sm text-black/60">La suppression est définitive.</p>
        <FormulaireAction
          action={supprimerEvenementAction}
          libelleBouton="Supprimer l'événement"
          libelleEnCours="Suppression…"
          variante="danger"
          confirmation={`Supprimer définitivement « ${evenement.titre} » ?`}
          className="mt-4"
        >
          <input type="hidden" name="id" value={evenement.id} />
        </FormulaireAction>
      </section>
    </div>
  );
}
