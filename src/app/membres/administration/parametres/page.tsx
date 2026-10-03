import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, CLASSE_CHAMP, CLASSE_LIBELLE, EnTeteAdmin } from "@/components/admin/ui";
import { INSTRUCTIONS_PAIEMENT_DEFAUT } from "@/lib/adhesion";
import { sessionAvec } from "@/lib/autorisation";
import { lireParametre } from "@/lib/parametres";
import { enregistrerInstructionsAction } from "./actions";

export default async function ParametresPage() {
  if (!(await sessionAvec("parametres.gerer"))) return <AccesRefuse />;
  const instructions = await lireParametre("instructionsPaiement");

  return (
    <div>
      <EnTeteAdmin titre="Paramètres" description="Réglages de l'adhésion et des cotisations." />

      <FormulaireAction
        action={enregistrerInstructionsAction}
        libelleBouton="Enregistrer"
        className="mt-6 space-y-3 rounded-lg border border-black/10 p-5"
      >
        <label htmlFor="instructionsPaiement" className={CLASSE_LIBELLE}>
          Instructions de paiement
        </label>
        <p className="text-sm text-black/60">
          Affichées au futur membre après l&rsquo;envoi de sa demande d&rsquo;adhésion et reprises dans l&rsquo;accusé de réception. Indiquez
          par exemple l&rsquo;adresse de virement Interac ou les coordonnées bancaires une fois le compte ouvert.
        </p>
        <textarea
          id="instructionsPaiement"
          name="instructionsPaiement"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          defaultValue={instructions}
          className={CLASSE_CHAMP}
        />
        <p className="text-xs text-black/50">Texte par défaut : « {INSTRUCTIONS_PAIEMENT_DEFAUT} »</p>
      </FormulaireAction>
    </div>
  );
}
