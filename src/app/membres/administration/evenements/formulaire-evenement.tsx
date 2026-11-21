import type { Evenement, FormuleEvenement } from "@/generated/prisma/client";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { CLASSE_CHAMP, CLASSE_LIBELLE } from "@/components/admin/ui";
import { LIBELLES_VISIBILITE, PLAN_NB_ANNEES, libelleAnneePlan } from "@/lib/contenu";
import { versChampDateHeure } from "@/lib/dates";
import { formulesVersTexte } from "@/lib/evenements";
import { creerEvenementAction, modifierEvenementAction } from "./actions";

type EvenementAvecFormules = Evenement & { formules: FormuleEvenement[] };

export function FormulaireEvenement({ evenement }: { evenement?: EvenementAvecFormules }) {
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
        <label htmlFor="image" className={CLASSE_LIBELLE}>
          Affiche officielle <span className="font-normal text-black/50">(facultatif)</span>
        </label>
        <input
          id="image"
          name="image"
          maxLength={500}
          defaultValue={evenement?.image ?? ""}
          className={CLASSE_CHAMP}
          placeholder="/images/evenements/mon-evenement-affiche.jpg"
        />
        <p className="mt-1 text-xs text-black/50">
          Affichée en haut de la liste des événements. Chemin d&rsquo;un fichier placé dans <code>public/</code>.
        </p>
      </div>

      <div>
        <label htmlFor="imageCarte" className={CLASSE_LIBELLE}>
          Photo d&rsquo;ambiance <span className="font-normal text-black/50">(facultatif)</span>
        </label>
        <input
          id="imageCarte"
          name="imageCarte"
          maxLength={500}
          defaultValue={evenement?.imageCarte ?? ""}
          className={CLASSE_CHAMP}
          placeholder="/images/evenements/mon-evenement-table.jpg"
        />
        <p className="mt-1 text-xs text-black/50">
          Affichée dans les cartes et sur la page de l&rsquo;événement. Laissez vide pour reprendre l&rsquo;affiche.
        </p>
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

      <fieldset className="space-y-4 rounded-md border border-black/10 p-4">
        <legend className="px-1 text-sm font-semibold text-aura-navy">Inscriptions publiques</legend>
        <label className="flex items-start gap-2 text-sm text-black/70">
          <input
            type="checkbox"
            name="inscriptionPublique"
            value="oui"
            defaultChecked={evenement?.inscriptionPublique}
            className="mt-0.5 h-4 w-4 accent-aura-navy"
          />
          <span>Ouvrir les inscriptions au grand public, sans compte membre.</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="capacite" className={CLASSE_LIBELLE}>
              Capacité <span className="font-normal text-black/50">(facultatif)</span>
            </label>
            <input
              id="capacite"
              name="capacite"
              type="number"
              min={1}
              step={1}
              defaultValue={evenement?.capacite ?? ""}
              className={CLASSE_CHAMP}
              placeholder="Aucune limite"
            />
          </div>
          <div>
            <label htmlFor="dateLimiteInscription" className={CLASSE_LIBELLE}>
              Date limite d&rsquo;inscription <span className="font-normal text-black/50">(facultatif)</span>
            </label>
            <input
              id="dateLimiteInscription"
              name="dateLimiteInscription"
              type="datetime-local"
              defaultValue={versChampDateHeure(evenement?.dateLimiteInscription)}
              className={CLASSE_CHAMP}
            />
          </div>
        </div>

        <div>
          <label htmlFor="formules" className={CLASSE_LIBELLE}>
            Formules et tarifs
          </label>
          <textarea
            id="formules"
            name="formules"
            rows={5}
            defaultValue={formulesVersTexte(evenement?.formules ?? [])}
            className={CLASSE_CHAMP}
            placeholder={"Forfait solo | 60 | 1\nForfait couple | 100 | 2\nEnfant (0 à 11 ans) | 0 | 1"}
          />
          <p className="mt-1 text-xs text-black/50">
            Une formule par ligne : « Libellé | Prix en dollars | Nombre de personnes ». Le nombre de personnes est
            facultatif (1 par défaut). Un prix de 0 affiche « Gratuit ».
          </p>
        </div>
      </fieldset>

      {!evenement && (
        <label className="flex items-center gap-2 text-sm text-black/70 sm:col-span-2">
        <input type="checkbox" name="notifier" value="oui" defaultChecked className="h-4 w-4 accent-aura-navy" />
        Annoncer l&rsquo;événement aux membres par courriel (sauf « Équipe d&rsquo;administration »)
        </label>
      )}
    </FormulaireAction>
  );
}
