"use client";

import { useActionState } from "react";
import { changerMotDePasseAction } from "./actions";
import { MessageFormulaire, classeBouton, classeChamp, classeLibelle } from "@/components/message-formulaire";

export function FormulaireMotDePasse({ obligatoire = false }: { obligatoire?: boolean }) {
  const [etat, action, enCours] = useActionState(changerMotDePasseAction, undefined);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="ancien" className={classeLibelle}>
          {obligatoire ? "Mot de passe temporaire" : "Mot de passe actuel"}
        </label>
        <input id="ancien" name="ancien" type="password" autoComplete="current-password" required className={classeChamp} />
      </div>
      <div>
        <label htmlFor="nouveau" className={classeLibelle}>
          Nouveau mot de passe
        </label>
        <input
          id="nouveau"
          name="nouveau"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          aria-describedby="nouveau-aide"
          className={classeChamp}
        />
        <p id="nouveau-aide" className="mt-1 text-xs text-black/60">
          Au moins 12 caractères. Une phrase de passe facile à retenir est une bonne option.
        </p>
      </div>
      <div>
        <label htmlFor="confirmation" className={classeLibelle}>
          Confirmer le nouveau mot de passe
        </label>
        <input
          id="confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          className={classeChamp}
        />
      </div>

      <MessageFormulaire erreur={etat?.erreur} succes={etat?.succes} />

      <button type="submit" disabled={enCours} className={classeBouton}>
        {enCours ? "Enregistrement..." : "Changer le mot de passe"}
      </button>
    </form>
  );
}
