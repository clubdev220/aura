import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, CLASSE_CHAMP, CLASSE_LIBELLE, EnTeteAdmin, ErreurFlash, EtatVide, MessageFlash, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { LIBELLES_VISIBILITE, formaterTaille } from "@/lib/contenu";
import { formaterDate } from "@/lib/dates";
import { EXTENSIONS_ACCEPTEES } from "@/lib/documents";
import { prisma } from "@/lib/prisma";
import { modifierDocumentAction, supprimerDocumentAction } from "./actions";
import { FormulaireTeleversement } from "./formulaire-televersement";

export default async function AdminDocumentsPage({ searchParams }: PageProps<"/membres/administration/documents">) {
  if (!(await sessionAvec("documents.gerer"))) return <AccesRefuse />;
  const { message, erreur } = await searchParams;

  const documents = await prisma.document.findMany({
    orderBy: { createdAt: "desc" },
    include: { uploadedBy: { select: { email: true } } },
  });

  return (
    <div>
      <EnTeteAdmin
        titre="Documents internes"
        description="Procès-verbaux, rapports et ressources partagés avec les membres. Les fichiers ne sont jamais publics."
      />
      <MessageFlash code={message} />
      <ErreurFlash code={erreur} />

      <FormulaireTeleversement extensions={EXTENSIONS_ACCEPTEES} />

      {documents.length === 0 ? (
        <EtatVide titre="Aucun document téléversé.">Les documents ajoutés apparaîtront ici et dans l&rsquo;espace membres.</EtatVide>
      ) : (
        <ul className="mt-8 divide-y divide-black/10 border-y border-black/10">
          {documents.map((d) => (
            <li key={d.id} className="py-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pastille couleur={d.visibilite === "ADMIN" ? "rouge" : "gris"}>{LIBELLES_VISIBILITE[d.visibilite]}</Pastille>
                    {d.categorie && <Pastille couleur="navy">{d.categorie}</Pastille>}
                  </div>
                  <p className="mt-1 truncate font-semibold text-aura-navy">{d.titre}</p>
                  <p className="text-xs text-black/50">
                    {formaterDate(d.createdAt)} · {formaterTaille(d.taille)} · {d.uploadedBy.email}
                  </p>
                </div>
                <a
                  href={`/api/documents/${d.id}?telecharger=1`}
                  className="shrink-0 text-sm font-medium text-aura-navy underline underline-offset-2 hover:text-aura-red"
                >
                  Télécharger
                </a>
              </div>

              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-black/60 hover:text-aura-navy">Modifier ou supprimer</summary>
                <div className="mt-3 grid gap-4 rounded-lg border border-black/10 p-4">
                  <FormulaireAction action={modifierDocumentAction} libelleBouton="Enregistrer" className="grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="id" value={d.id} />
                    <div>
                      <label htmlFor={`titre-${d.id}`} className={CLASSE_LIBELLE}>
                        Titre
                      </label>
                      <input id={`titre-${d.id}`} name="titre" required maxLength={200} defaultValue={d.titre} className={CLASSE_CHAMP} />
                    </div>
                    <div>
                      <label htmlFor={`categorie-${d.id}`} className={CLASSE_LIBELLE}>
                        Catégorie
                      </label>
                      <input id={`categorie-${d.id}`} name="categorie" maxLength={80} defaultValue={d.categorie ?? ""} className={CLASSE_CHAMP} />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={`description-${d.id}`} className={CLASSE_LIBELLE}>
                        Description
                      </label>
                      <textarea
                        id={`description-${d.id}`}
                        name="description"
                        rows={2}
                        maxLength={1000}
                        defaultValue={d.description ?? ""}
                        className={CLASSE_CHAMP}
                      />
                    </div>
                    <div>
                      <label htmlFor={`visibilite-${d.id}`} className={CLASSE_LIBELLE}>
                        Visibilité
                      </label>
                      <select
                        id={`visibilite-${d.id}`}
                        name="visibilite"
                        defaultValue={d.visibilite === "ADMIN" ? "ADMIN" : "MEMBRES"}
                        className={CLASSE_CHAMP}
                      >
                        <option value="MEMBRES">Membres connectés</option>
                        <option value="ADMIN">Équipe d&rsquo;administration</option>
                      </select>
                    </div>
                  </FormulaireAction>
                  <FormulaireAction
                    action={supprimerDocumentAction}
                    libelleBouton="Supprimer ce document"
                    libelleEnCours="Suppression…"
                    variante="lien-danger"
                    confirmation={`Supprimer définitivement « ${d.titre} » et son fichier ?`}
                  >
                    <input type="hidden" name="id" value={d.id} />
                  </FormulaireAction>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
