import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, CLASSE_CHAMP, CLASSE_LIBELLE, EnTeteAdmin } from "@/components/admin/ui";
import { INSTRUCTIONS_PAIEMENT_DEFAUT } from "@/lib/adhesion";
import { INSTRUCTIONS_PAIEMENT_EVENEMENT_DEFAUT } from "@/lib/billets";
import { sessionAvec } from "@/lib/autorisation";
import { lireParametre } from "@/lib/parametres";
import { CATEGORIES_COTISATION } from "@/lib/adhesion";
import {
  enregistrerInstructionsAction,
  enregistrerInstructionsEvenementAction,
  enregistrerParametresCotisationsAction,
} from "./actions";

export default async function ParametresPage() {
  if (!(await sessionAvec("parametres.gerer"))) return <AccesRefuse />;
  const [instructions, instructionsEvenement, individuel, entrepreneur, partenaire, delai] = await Promise.all([
    lireParametre("instructionsPaiement"),
    lireParametre("instructionsPaiementEvenement"),
    lireParametre("montantIndividuel"),
    lireParametre("montantEntrepreneur"),
    lireParametre("montantPartenaire"),
    lireParametre("delaiGraceJours"),
  ]);
  const montants = [
    { nom: "montantIndividuel", libelle: CATEGORIES_COTISATION.INDIVIDUEL.libelle, valeur: individuel },
    { nom: "montantEntrepreneur", libelle: CATEGORIES_COTISATION.ENTREPRENEUR.libelle, valeur: entrepreneur },
    { nom: "montantPartenaire", libelle: CATEGORIES_COTISATION.PARTENAIRE.libelle, valeur: partenaire },
  ];

  return (
    <div>
      <EnTeteAdmin titre="Paramètres" description="Réglages de l'adhésion et des cotisations." />

      <FormulaireAction
        action={enregistrerParametresCotisationsAction}
        libelleBouton="Enregistrer"
        className="mt-6 grid gap-4 rounded-lg border border-black/10 p-5 sm:grid-cols-2"
        classeBouton="sm:col-span-2"
      >
        <div className="sm:col-span-2">
          <h2 className="font-semibold text-aura-navy">Cotisation annuelle</h2>
          <p className="mt-1 text-sm text-black/60">
            Montants proposés à la création des cotisations (acceptation d&rsquo;une adhésion, génération annuelle). Les cotisations déjà
            créées ne changent pas.
          </p>
        </div>
        {montants.map((m) => (
          <div key={m.nom}>
            <label htmlFor={m.nom} className={CLASSE_LIBELLE}>
              {m.libelle} ($ par année)
            </label>
            <input id={m.nom} name={m.nom} required inputMode="decimal" defaultValue={m.valeur} className={CLASSE_CHAMP} />
          </div>
        ))}
        <div>
          <label htmlFor="delaiGraceJours" className={CLASSE_LIBELLE}>
            Délai de grâce avant « En retard » (jours)
          </label>
          <input id="delaiGraceJours" name="delaiGraceJours" type="number" min={0} max={365} required defaultValue={delai} className={CLASSE_CHAMP} />
        </div>
      </FormulaireAction>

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

      <FormulaireAction
        action={enregistrerInstructionsEvenementAction}
        libelleBouton="Enregistrer"
        className="mt-6 space-y-3 rounded-lg border border-black/10 p-5"
      >
        <label htmlFor="instructionsPaiementEvenement" className={CLASSE_LIBELLE}>
          Instructions de paiement — inscriptions aux événements
        </label>
        <p className="text-sm text-black/60">
          Affichées au participant après son inscription publique et reprises dans le courriel d&rsquo;attente de paiement.
          Indiquez l&rsquo;adresse de virement Interac et rappelez que le code du billet doit figurer dans le message.
        </p>
        <textarea
          id="instructionsPaiementEvenement"
          name="instructionsPaiementEvenement"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          defaultValue={instructionsEvenement}
          className={CLASSE_CHAMP}
        />
        <p className="text-xs text-black/50">Texte par défaut : « {INSTRUCTIONS_PAIEMENT_EVENEMENT_DEFAUT} »</p>
      </FormulaireAction>
    </div>
  );
}
