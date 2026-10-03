"use client";

import { useActionState } from "react";
import { MessageFormulaire, classeBouton } from "@/components/message-formulaire";
import { modifierConfidentialiteAction } from "./actions";

type Choix = { annuaireCourriel: boolean; annuaireTelephone: boolean; annuaireProfil: boolean; conseilNomPublic: boolean };

function Case({ nom, defaut, children }: { nom: keyof Choix; defaut: boolean; children: React.ReactNode }) {
  return (
    <label className="flex gap-3 text-sm text-black/80">
      <input type="checkbox" name={nom} value="oui" defaultChecked={defaut} className="mt-0.5 h-4 w-4 shrink-0 accent-aura-navy" />
      <span>{children}</span>
    </label>
  );
}

export function FormulaireConfidentialite({ choix, estDirigeant }: { choix: Choix; estDirigeant: boolean }) {
  const [etat, action, enCours] = useActionState(modifierConfidentialiteAction, undefined);

  return (
    <form action={action} className="space-y-4">
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-aura-navy">Annuaire des membres (visible des seuls membres connectés)</legend>
        <Case nom="annuaireCourriel" defaut={choix.annuaireCourriel}>
          Afficher mon courriel
        </Case>
        <Case nom="annuaireTelephone" defaut={choix.annuaireTelephone}>
          Afficher mon numéro de téléphone
        </Case>
        <Case nom="annuaireProfil" defaut={choix.annuaireProfil}>
          Afficher ma ville et mon organisation
        </Case>
      </fieldset>
      {estDirigeant && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-aura-navy">Page publique « Notre conseil »</legend>
          <Case nom="conseilNomPublic" defaut={choix.conseilNomPublic}>
            J&rsquo;accepte que mon prénom et mon nom soient affichés publiquement avec mon poste au conseil d&rsquo;administration.
            Sans cet accord, seul l&rsquo;intitulé du poste apparaît.
          </Case>
        </fieldset>
      )}

      <MessageFormulaire erreur={etat?.erreur} succes={etat?.succes} />

      <button type="submit" disabled={enCours} className={classeBouton}>
        {enCours ? "Enregistrement..." : "Enregistrer mes choix"}
      </button>
    </form>
  );
}
