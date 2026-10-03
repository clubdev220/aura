"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { basculerParticipationAction } from "./actions";

export function BoutonParticipation({ evenementId, inscrit, participants }: { evenementId: string; inscrit: boolean; participants: number }) {
  const [etat, action, enCours] = useActionState(basculerParticipationAction, undefined);
  // Après l'action, la page est rafraîchie : `inscrit` et `participants` viennent du serveur.
  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-3 sm:ml-[5.25rem]">
      <input type="hidden" name="evenementId" value={evenementId} />
      {inscrit ? (
        <>
          <span className="inline-flex items-center gap-1 rounded-md bg-aura-green/10 px-3 py-1.5 text-sm font-semibold text-aura-green">
            <Check size={16} aria-hidden /> Vous participez
          </span>
          <button type="submit" disabled={enCours} className="text-sm text-black/60 underline hover:text-aura-red disabled:opacity-50">
            {enCours ? "…" : "Annuler ma participation"}
          </button>
        </>
      ) : (
        <button
          type="submit"
          disabled={enCours}
          className="rounded-md border-2 border-aura-navy px-4 py-1.5 text-sm font-semibold text-aura-navy hover:bg-aura-navy hover:text-white disabled:opacity-50"
        >
          {enCours ? "Inscription…" : "Je participe"}
        </button>
      )}
      <span className="text-xs text-black/50">{participants} participant(s) inscrit(s)</span>
      {etat?.erreur && (
        <p role="alert" className="w-full text-sm text-aura-red">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
