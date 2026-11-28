import { notFound } from "next/navigation";
import Link from "next/link";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, LienRetour, MessageFlash } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { formaterMontant, LIBELLES_MODE_INSCRIPTION } from "@/lib/evenements";
import { personnesDe } from "@/lib/inscriptions";
import { prisma } from "@/lib/prisma";
import { supprimerEvenementAction } from "../actions";
import { FormulaireEvenement } from "../formulaire-evenement";

export default async function ModifierEvenementPage({ params, searchParams }: PageProps<"/membres/administration/evenements/[id]">) {
  if (!(await sessionAvec("evenements.gerer"))) return <AccesRefuse />;
  const { id } = await params;
  const { message } = await searchParams;
  const evenement = await prisma.evenement.findUnique({
    where: { id },
    include: {
      formules: { orderBy: { ordre: "asc" }, include: { _count: { select: { lignes: true } } } },
      inscriptionsPubliques: {
        select: { statut: true, montantTotal: true, placesHorsFormule: true, utiliseeLe: true, lignes: { select: { personnes: true } } },
      },
    },
  });
  if (!evenement) notFound();

  const actives = evenement.inscriptionsPubliques.filter((i) => i.statut !== "ANNULEE");
  const nbInscriptions = actives.length;
  const personnes = actives.reduce((n, i) => n + personnesDe(i), 0);
  const presents = actives.filter((i) => i.utiliseeLe).reduce((n, i) => n + personnesDe(i), 0);
  const encaisse = actives.filter((i) => i.statut === "PAYEE").reduce((n, i) => n + Number(i.montantTotal), 0);
  const enAttente = actives.filter((i) => i.statut === "EN_ATTENTE").length;

  return (
    <div>
      <LienRetour href="/membres/administration/evenements" libelle="Tous les événements" />
      <h1 className="mt-2 text-2xl font-bold text-aura-navy">{evenement.titre}</h1>
      <MessageFlash code={message} />

      <nav aria-label="Sections de l'événement" className="mt-4 flex gap-1 border-b border-black/10">
        <span aria-current="page" className="-mb-px border-b-2 border-aura-navy px-3 py-2 text-sm font-semibold text-aura-navy">
          Informations et tarifs
        </span>
        <Link
          href={`/membres/administration/inscriptions/${evenement.id}`}
          className="px-3 py-2 text-sm font-medium text-black/60 hover:text-aura-navy"
        >
          Inscriptions ({nbInscriptions})
        </Link>
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-lg bg-black/[0.03] px-4 py-3 text-sm text-black/70">
        <span>
          Mode : <strong className="text-aura-navy">{LIBELLES_MODE_INSCRIPTION[evenement.modeInscription]}</strong>
        </span>
        <span>
          {personnes} personne(s){evenement.capacite ? ` sur ${evenement.capacite}` : ""}
        </span>
        <span>Encaissé : {formaterMontant(encaisse)}</span>
        {enAttente > 0 && <span className="font-medium text-[#7a5a00]">{enAttente} paiement(s) en attente</span>}
        {presents > 0 && <span className="font-medium text-aura-green">{presents} présent(s)</span>}
        <Link href={`/membres/administration/inscriptions/${evenement.id}`} className="font-medium text-aura-navy underline underline-offset-2">
          Gérer les inscriptions
        </Link>
      </div>

      <FormulaireEvenement evenement={evenement} />

      <section className="mt-10 rounded-lg border border-aura-red/30 p-5">
        <h2 className="font-semibold text-aura-red">Supprimer cet événement</h2>
        <p className="mt-1 text-sm text-black/60">
          La suppression est définitive : les inscriptions et les billets de l&rsquo;événement sont supprimés aussi.
        </p>
        <FormulaireAction
          action={supprimerEvenementAction}
          libelleBouton="Supprimer l'événement"
          libelleEnCours="Suppression…"
          variante="danger"
          confirmation={`Supprimer définitivement « ${evenement.titre} » et toutes ses inscriptions ?`}
          className="mt-4"
        >
          <input type="hidden" name="id" value={evenement.id} />
        </FormulaireAction>
      </section>
    </div>
  );
}
