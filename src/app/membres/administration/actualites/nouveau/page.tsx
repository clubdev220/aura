import { AccesRefuse, LienRetour } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { FormulaireArticle } from "../formulaire-article";

export default async function NouvelleActualitePage() {
  if (!(await sessionAvec("actualites.gerer"))) return <AccesRefuse />;
  return (
    <div>
      <LienRetour href="/membres/administration/actualites" libelle="Toutes les actualités" />
      <h1 className="mt-2 text-2xl font-bold text-aura-navy">Nouvelle actualité</h1>
      <FormulaireArticle />
    </div>
  );
}
