"use client";

import Link from "next/link";
import { useActionState } from "react";
import { reinitialiserMotDePasseAction } from "./actions";
import { MessageFormulaire, classeBouton, classeChamp, classeLibelle } from "@/components/message-formulaire";

export function FormulaireReinitialisation({ jeton }: { jeton: string }) {
  const [etat, action, enCours] = useActionState(reinitialiserMotDePasseAction, undefined);

  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="jeton" value={jeton} />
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
          Au moins 12 caractères.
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

      <MessageFormulaire erreur={etat?.erreur} />
      {etat?.jetonInvalide && (
        <p className="text-sm">
          <Link href="/connexion/mot-de-passe-oublie" className="font-medium text-aura-navy underline">
            Demander un nouveau lien
          </Link>
        </p>
      )}

      <button type="submit" disabled={enCours} className={`w-full ${classeBouton}`}>
        {enCours ? "Enregistrement..." : "Enregistrer le nouveau mot de passe"}
      </button>
    </form>
  );
}
