"use client";

import { useActionState } from "react";
import { connexionAction } from "./actions";

export function ConnexionForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, pending] = useActionState(connexionAction, undefined);

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-aura-navy">
          Courriel
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="mt-1 w-full rounded-md border border-black/20 px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-aura-navy">
          Mot de passe
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          className="mt-1 w-full rounded-md border border-black/20 px-3 py-2"
        />
      </div>

      {state?.erreur && <p className="text-sm text-aura-red">{state.erreur}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-aura-navy px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Connexion..." : "Se connecter"}
      </button>
    </form>
  );
}
