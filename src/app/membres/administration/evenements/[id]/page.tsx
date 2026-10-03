import { notFound } from "next/navigation";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, LienRetour } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { prisma } from "@/lib/prisma";
import { supprimerEvenementAction } from "../actions";
import { FormulaireEvenement } from "../formulaire-evenement";

export default async function ModifierEvenementPage({ params }: PageProps<"/membres/administration/evenements/[id]">) {
  if (!(await sessionAvec("evenements.gerer"))) return <AccesRefuse />;
  const { id } = await params;
  const evenement = await prisma.evenement.findUnique({ where: { id } });
  if (!evenement) notFound();

  return (
    <div>
      <LienRetour href="/membres/administration/evenements" libelle="Tous les événements" />
      <h1 className="mt-2 text-2xl font-bold text-aura-navy">Modifier l&rsquo;événement</h1>
      <FormulaireEvenement evenement={evenement} />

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
