import type { Evenement, FormuleEvenement } from "@/generated/prisma/client";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { CLASSE_CHAMP, CLASSE_LIBELLE } from "@/components/admin/ui";
import { LIBELLES_VISIBILITE, PLAN_NB_ANNEES, libelleAnneePlan } from "@/lib/contenu";
import { versChampDateHeure } from "@/lib/dates";
import { creerEvenementAction, modifierEvenementAction } from "./actions";
import { EditeurInscriptions, type FormuleEditable } from "./editeur-formules";

type EvenementAvecFormules = Evenement & { formules: (FormuleEvenement & { _count?: { lignes: number } })[] };

const CLASSE_SECTION = "space-y-4 rounded-lg border border-black/10 p-5";
const CLASSE_TITRE_SECTION = "px-1 text-base font-semibold text-aura-navy";

const montantVersChamp = (v: { toString(): string } | null) => (v === null ? "" : String(Number(v.toString())).replace(".", ","));

export function FormulaireEvenement({ evenement }: { evenement?: EvenementAvecFormules }) {
  const formules: FormuleEditable[] = (evenement?.formules ?? []).map((f) => ({
    id: f.id,
    libelle: f.libelle,
    prix: montantVersChamp(f.prix),
    prixMembre: montantVersChamp(f.prixMembre),
    placesParFormule: String(f.placesParFormule),
    actif: f.actif,
    utilisee: (f._count?.lignes ?? 0) > 0,
  }));

  return (
    <FormulaireAction
      action={evenement ? modifierEvenementAction : creerEvenementAction}
      libelleBouton={evenement ? "Enregistrer les modifications" : "Créer l'événement"}
      className="mt-6 space-y-6"
    >
      {evenement && <input type="hidden" name="id" value={evenement.id} />}

      <fieldset className={CLASSE_SECTION}>
      <legend className={CLASSE_TITRE_SECTION}>1. Informations</legend>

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

      </fieldset>

      <fieldset className={CLASSE_SECTION}>
      <legend className={CLASSE_TITRE_SECTION}>2. Images</legend>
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

      </fieldset>

      <fieldset className={CLASSE_SECTION}>
      <legend className={CLASSE_TITRE_SECTION}>3. Présentation</legend>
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
        <p className="mt-1 text-xs text-black/50">
          Les inscriptions du grand public exigent la visibilité « Public ».
        </p>
      </div>
      </fieldset>

      <fieldset className={CLASSE_SECTION}>
        <legend className={CLASSE_TITRE_SECTION}>4. Inscriptions et tarifs</legend>
        <EditeurInscriptions modeInitial={evenement?.modeInscription ?? "MEMBRES"} formulesInitiales={formules} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="capacite" className={CLASSE_LIBELLE}>
              Capacité totale <span className="font-normal text-black/50">(facultatif)</span>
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
            <p className="mt-1 text-xs text-black/50">Nombre de personnes, membres et public confondus.</p>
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
