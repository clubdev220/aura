import { notFound } from "next/navigation";
import Link from "next/link";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, LienRetour } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { LIBELLES_STATUT_BILLET } from "@/lib/billets";
import { formaterMontant } from "@/lib/cotisations";
import { prisma } from "@/lib/prisma";
import { formaterDate, formaterDateHeure } from "@/lib/dates";
import {
  annulerInscriptionPubliqueAction,
  marquerBilletUtiliseAction,
  marquerInscriptionPayeeAction,
  supprimerEvenementAction,
} from "../actions";
import { FormulaireEvenement } from "../formulaire-evenement";

const STYLES_STATUT = {
  EN_ATTENTE: "border-aura-honey/60 bg-aura-honey/15 text-aura-ink",
  PAYEE: "border-aura-forest/30 bg-aura-forest/10 text-aura-forest-dark",
  ANNULEE: "border-aura-red/30 bg-aura-red/10 text-aura-maple-dark",
} as const;

export default async function ModifierEvenementPage({ params }: PageProps<"/membres/administration/evenements/[id]">) {
  if (!(await sessionAvec("evenements.gerer"))) return <AccesRefuse />;
  const { id } = await params;
  const evenement = await prisma.evenement.findUnique({
    where: { id },
    include: {
      formules: { orderBy: { ordre: "asc" } },
      inscriptions: {
        orderBy: { createdAt: "asc" },
        include: { membre: { select: { prenom: true, nom: true, telephone: true, user: { select: { email: true } } } } },
      },
      inscriptionsPubliques: {
        orderBy: { createdAt: "asc" },
        include: { lignes: { include: { formule: { select: { libelle: true } } } } },
      },
    },
  });
  if (!evenement) notFound();

  const totalPersonnes = evenement.inscriptionsPubliques.reduce(
    (n, i) => n + i.lignes.reduce((s, l) => s + l.personnes, 0),
    0,
  );
  const montantInscription = (i: (typeof evenement.inscriptionsPubliques)[number]) =>
    i.lignes.reduce((s, l) => s + Number(l.prixUnitaire) * l.quantite, 0);
  const totalMontant = evenement.inscriptionsPubliques.reduce((n, i) => n + montantInscription(i), 0);
  const payees = evenement.inscriptionsPubliques.filter((i) => i.statut === "PAYEE");
  const enAttente = evenement.inscriptionsPubliques.filter((i) => i.statut === "EN_ATTENTE");
  const totalPaye = payees.reduce((n, i) => n + montantInscription(i), 0);
  const totalEnAttente = enAttente.reduce((n, i) => n + montantInscription(i), 0);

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

      <section className="mt-10 rounded-lg border border-black/10 p-5">
        <h2 className="font-semibold text-aura-navy">
          Inscriptions du public ({evenement.inscriptionsPubliques.length})
        </h2>
        <p className="mt-1 text-sm text-black/60">
          {totalPersonnes} personne(s) attendue(s) · {formaterMontant(totalMontant)} ·{" "}
          {evenement.inscriptionPublique ? "inscriptions ouvertes" : "inscriptions fermées"}
        </p>
        {evenement.inscriptionsPubliques.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="font-medium text-aura-forest-dark">
              {payees.length} payée(s) : {formaterMontant(totalPaye)}
            </span>
            <span className="font-medium text-aura-gold-dark">
              {enAttente.length} en attente : {formaterMontant(totalEnAttente)}
            </span>
          </p>
        )}
        <p className="mt-2 text-xs text-black/50">
          Le paiement se fait par virement Interac. Vérifiez la réception, puis marquez l&rsquo;inscription comme payée :
          le billet QR est envoyé automatiquement au participant.
        </p>
        {evenement.inscriptionsPubliques.length === 0 ? (
          <p className="mt-2 text-sm text-black/60">Aucune inscription du public pour le moment.</p>
        ) : (
          <ul className="mt-4 divide-y divide-black/5 text-sm">
            {evenement.inscriptionsPubliques.map((i) => {
              const montant = montantInscription(i);
              return (
                <li key={i.id} className="py-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-aura-navy">
                        {i.prenom} {i.nom}
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${STYLES_STATUT[i.statut]}`}
                        >
                          {LIBELLES_STATUT_BILLET[i.statut]}
                        </span>
                      </p>
                      <p className="mt-0.5 text-black/60">
                        {i.courriel}
                        {i.telephone ? ` · ${i.telephone}` : ""} · inscrit le {formaterDate(i.createdAt)}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-black/55">Billet : {i.code}</p>
                    </div>
                    <p className="shrink-0 font-semibold text-aura-navy">{formaterMontant(montant)}</p>
                  </div>

                  <ul className="mt-2 space-y-0.5 text-black/70">
                    {i.lignes.map((l) => (
                      <li key={l.id}>
                        {l.quantite} × {l.formule.libelle} ({l.personnes} pers.) —{" "}
                        {formaterMontant(Number(l.prixUnitaire) * l.quantite)}
                      </li>
                    ))}
                  </ul>
                  {i.message && <p className="mt-1 text-black/60 italic">« {i.message} »</p>}

                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Link
                      href={`/evenements/${evenement.id}/billet/${i.code}`}
                      target="_blank"
                      className="text-xs font-semibold text-aura-navy underline underline-offset-2 hover:text-aura-red"
                    >
                      Ouvrir le billet
                    </Link>

                    {i.statut === "EN_ATTENTE" && (
                      <>
                        <FormulaireAction
                          action={marquerInscriptionPayeeAction}
                          libelleBouton="Marquer comme payé"
                          libelleEnCours="Validation…"
                          variante="principal"
                          classeBouton="!px-3 !py-1.5 !text-xs"
                        >
                          <input type="hidden" name="inscriptionId" value={i.id} />
                        </FormulaireAction>
                        <FormulaireAction
                          action={annulerInscriptionPubliqueAction}
                          libelleBouton="Annuler l’inscription"
                          libelleEnCours="Annulation…"
                          variante="lien-danger"
                          confirmation={`Annuler l'inscription de ${i.prenom} ${i.nom} ?`}
                        >
                          <input type="hidden" name="inscriptionId" value={i.id} />
                        </FormulaireAction>
                      </>
                    )}

                    {i.statut === "PAYEE" && (
                      <>
                        {i.utiliseeLe ? (
                          <span className="text-xs font-medium text-aura-forest-dark">
                            Entrée validée le {formaterDateHeure(i.utiliseeLe)}
                          </span>
                        ) : (
                          <FormulaireAction
                            action={marquerBilletUtiliseAction}
                            libelleBouton="Marquer l’entrée"
                            libelleEnCours="Validation…"
                            variante="principal"
                            classeBouton="!px-3 !py-1.5 !text-xs"
                            confirmation={`Valider l'entrée de ${i.prenom} ${i.nom} ?`}
                          >
                            <input type="hidden" name="inscriptionId" value={i.id} />
                          </FormulaireAction>
                        )}
                        <FormulaireAction
                          action={annulerInscriptionPubliqueAction}
                          libelleBouton="Annuler l’inscription"
                          libelleEnCours="Annulation…"
                          variante="lien-danger"
                          confirmation={`Annuler l'inscription payée de ${i.prenom} ${i.nom} ?`}
                        >
                          <input type="hidden" name="inscriptionId" value={i.id} />
                        </FormulaireAction>
                      </>
                    )}

                    {i.statut === "ANNULEE" && i.annuleeLe && (
                      <span className="text-xs text-black/50">Annulée le {formaterDate(i.annuleeLe)}</span>
                    )}
                  </div>
                </li>
              );
            })}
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
