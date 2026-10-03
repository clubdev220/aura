"use client";

import { useActionState } from "react";
import { demanderReinitialisationAction } from "./actions";
import { MessageFormulaire, classeBouton, classeChamp, classeLibelle } from "@/components/message-formulaire";

export function FormulaireMotDePasseOublie() {
  const [etat, action, enCours] = useActionState(demanderReinitialisationAction, undefined);

  return (
    <form action={action} className="mt-8 space-y-4">
      <div>
        <label htmlFor="email" className={classeLibelle}>
          Courriel
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={etat?.courriel}
          className={classeChamp}
        />
      </div>

      <MessageFormulaire erreur={etat?.erreur} succes={etat?.succes} />

      <button type="submit" disabled={enCours} className={`w-full ${classeBouton}`}>
        {enCours ? "Envoi..." : "Recevoir un lien de réinitialisation"}
      </button>
    </form>
  );
}
