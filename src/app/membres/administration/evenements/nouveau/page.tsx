import { AccesRefuse, LienRetour } from "@/components/admin/ui";
import { sessionAdmin } from "@/lib/autorisation";
import { FormulaireEvenement } from "../formulaire-evenement";

export default async function NouvelEvenementPage() {
  if (!(await sessionAdmin())) return <AccesRefuse />;
  return (
    <div>
      <LienRetour href="/membres/administration/evenements" libelle="Tous les événements" />
      <h1 className="mt-2 text-2xl font-bold text-aura-navy">Nouvel événement</h1>
      <FormulaireEvenement />
    </div>
  );
}
