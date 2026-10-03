import type { Evenement } from "@/generated/prisma/client";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { CLASSE_CHAMP, CLASSE_LIBELLE } from "@/components/admin/ui";
import { LIBELLES_VISIBILITE, PLAN_NB_ANNEES, libelleAnneePlan } from "@/lib/contenu";
import { versChampDateHeure } from "@/lib/dates";
import { creerEvenementAction, modifierEvenementAction } from "./actions";

export function FormulaireEvenement({ evenement }: { evenement?: Evenement }) {
  return (
    <FormulaireAction
      action={evenement ? modifierEvenementAction : creerEvenementAction}
      libelleBouton={evenement ? "Enregistrer les modifications" : "Créer l'événement"}
      className="mt-6 space-y-5 rounded-lg border border-black/10 p-5"
    >
      {evenement && <input type="hidden" name="id" value={evenement.id} />}

      <div>
        <label htmlFor="titre" className={CLASSE_LIBELLE}>
          Titre
        </label>
        <input id="titre" name="titre" required minLength={3} maxLength={200} defaultValue={evenement?.titre} className={CLASSE_CHAMP} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="dateDebut" className={CLASSE_LIBELLE}>
            Début <span className="font-normal text-black/50">(heure du Québec)</span>
          </label>
          <input
            id="dateDebut"
            name="dateDebut"
            type="datetime-local"
            required
            defaultValue={versChampDateHeure(evenement?.dateDebut)}
            className={CLASSE_CHAMP}
          />
        </div>
        <div>
          <label htmlFor="dateFin" className={CLASSE_LIBELLE}>
            Fin <span className="font-normal text-black/50">(facultatif)</span>
          </label>
          <input id="dateFin" name="dateFin" type="datetime-local" defaultValue={versChampDateHeure(evenement?.dateFin)} className={CLASSE_CHAMP} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lieu" className={CLASSE_LIBELLE}>
            Lieu <span className="font-normal text-black/50">(facultatif)</span>
          </label>
          <input id="lieu" name="lieu" maxLength={200} defaultValue={evenement?.lieu ?? ""} className={CLASSE_CHAMP} />
        </div>
        <div>
          <label htmlFor="anneePlan" className={CLASSE_LIBELLE}>
            Lien avec le plan d&rsquo;action
          </label>
          <select id="anneePlan" name="anneePlan" defaultValue={evenement?.anneePlan?.toString() ?? ""} className={CLASSE_CHAMP}>
            <option value="">Aucun</option>
            {Array.from({ length: PLAN_NB_ANNEES }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {libelleAnneePlan(n)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="description" className={CLASSE_LIBELLE}>
          Description
        </label>
        <textarea id="description" name="description" rows={8} required defaultValue={evenement?.description} className={CLASSE_CHAMP} />
        <p className="mt-1 text-xs text-black/50">Texte brut : laissez une ligne vide entre deux paragraphes.</p>
      </div>

      <div className="sm:w-1/2">
        <label htmlFor="visibilite" className={CLASSE_LIBELLE}>
          Visibilité
        </label>
        <select id="visibilite" name="visibilite" defaultValue={evenement?.visibilite ?? "PUBLIC"} className={CLASSE_CHAMP}>
          {Object.entries(LIBELLES_VISIBILITE).map(([valeur, libelle]) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>
      </div>
      {!evenement && (
        <label className="flex items-center gap-2 text-sm text-black/70 sm:col-span-2">
        <input type="checkbox" name="notifier" value="oui" defaultChecked className="h-4 w-4 accent-aura-navy" />
        Annoncer l&rsquo;événement aux membres par courriel (sauf « Équipe d&rsquo;administration »)
        </label>
      )}
    </FormulaireAction>
  );
}
