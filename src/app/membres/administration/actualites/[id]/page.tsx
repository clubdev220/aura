import { notFound } from "next/navigation";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, LienRetour } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { prisma } from "@/lib/prisma";
import { supprimerArticleAction } from "../actions";
import { FormulaireArticle } from "../formulaire-article";

export default async function ModifierActualitePage({ params }: PageProps<"/membres/administration/actualites/[id]">) {
  if (!(await sessionAvec("actualites.gerer"))) return <AccesRefuse />;
  const { id } = await params;
  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) notFound();

  return (
    <div>
      <LienRetour href="/membres/administration/actualites" libelle="Toutes les actualités" />
      <h1 className="mt-2 text-2xl font-bold text-aura-navy">Modifier l&rsquo;actualité</h1>
      <FormulaireArticle article={article} />

      <section className="mt-10 rounded-lg border border-aura-red/30 p-5">
        <h2 className="font-semibold text-aura-red">Supprimer cette actualité</h2>
        <p className="mt-1 text-sm text-black/60">La suppression est définitive.</p>
        <FormulaireAction
          action={supprimerArticleAction}
          libelleBouton="Supprimer l'actualité"
          libelleEnCours="Suppression…"
          variante="danger"
          confirmation={`Supprimer définitivement « ${article.titre} » ?`}
          className="mt-4"
        >
          <input type="hidden" name="id" value={article.id} />
        </FormulaireAction>
      </section>
    </div>
  );
}
