import type { Article } from "@/generated/prisma/client";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { CLASSE_CHAMP, CLASSE_LIBELLE } from "@/components/admin/ui";
import { LIBELLES_VISIBILITE } from "@/lib/contenu";
import { creerArticleAction, modifierArticleAction } from "./actions";

export function FormulaireArticle({ article }: { article?: Article }) {
  return (
    <FormulaireAction
      action={article ? modifierArticleAction : creerArticleAction}
      libelleBouton={article ? "Enregistrer les modifications" : "Créer l'actualité"}
      className="mt-6 space-y-5 rounded-lg border border-black/10 p-5"
    >
      {article && <input type="hidden" name="id" value={article.id} />}

      <div>
        <label htmlFor="titre" className={CLASSE_LIBELLE}>
          Titre
        </label>
        <input id="titre" name="titre" required minLength={3} maxLength={200} defaultValue={article?.titre} className={CLASSE_CHAMP} />
      </div>

      <div>
        <label htmlFor="slug" className={CLASSE_LIBELLE}>
          Adresse de la page <span className="font-normal text-black/50">(facultatif)</span>
        </label>
        <div className="mt-1 flex items-stretch">
          <span className="flex items-center rounded-l-md border border-r-0 border-black/20 bg-black/[.03] px-3 text-sm text-black/50">
            /actualites/
          </span>
          <input
            id="slug"
            name="slug"
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            defaultValue={article?.slug ?? ""}
            placeholder="générée à partir du titre"
            className="w-full min-w-0 rounded-r-md border border-black/20 px-3 py-2 text-sm focus:border-aura-navy focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="resume" className={CLASSE_LIBELLE}>
          Résumé <span className="font-normal text-black/50">(facultatif, affiché dans la liste)</span>
        </label>
        <textarea id="resume" name="resume" rows={2} maxLength={300} defaultValue={article?.resume ?? ""} className={CLASSE_CHAMP} />
      </div>

      <div>
        <label htmlFor="contenu" className={CLASSE_LIBELLE}>
          Contenu
        </label>
        <textarea id="contenu" name="contenu" rows={14} required defaultValue={article?.contenu} className={CLASSE_CHAMP} />
        <p className="mt-1 text-xs text-black/50">Texte brut : laissez une ligne vide entre deux paragraphes.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="visibilite" className={CLASSE_LIBELLE}>
            Visibilité
          </label>
          <select id="visibilite" name="visibilite" defaultValue={article?.visibilite ?? "PUBLIC"} className={CLASSE_CHAMP}>
            {Object.entries(LIBELLES_VISIBILITE).map(([valeur, libelle]) => (
              <option key={valeur} value={valeur}>
                {libelle}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="statut" className={CLASSE_LIBELLE}>
            Statut
          </label>
          <select id="statut" name="statut" defaultValue={article?.statut ?? "BROUILLON"} className={CLASSE_CHAMP}>
            <option value="BROUILLON">Brouillon (non visible)</option>
            <option value="PUBLIE">Publié</option>
          </select>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-black/70 sm:col-span-2">
        <input type="checkbox" name="notifier" value="oui" defaultChecked className="h-4 w-4 accent-aura-navy" />
        Avertir les membres par courriel à la publication (sauf « Équipe d&rsquo;administration »)
      </label>
    </FormulaireAction>
  );
}
