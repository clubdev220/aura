"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Check } from "lucide-react";
import { basculerParticipationAction } from "./actions";

export function BoutonParticipation({
  evenementId,
  inscrit,
  participants,
  lienBillet,
}: {
  evenementId: string;
  inscrit: boolean;
  participants: number;
  lienBillet?: string;
}) {
  const [etat, action, enCours] = useActionState(basculerParticipationAction, undefined);
  // Après l'action, la page est rafraîchie : `inscrit` et `participants` viennent du serveur.
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="evenementId" value={evenementId} />
      {inscrit ? (
        <>
          <span className="inline-flex items-center gap-1 rounded-md bg-aura-green/10 px-3 py-1.5 text-sm font-semibold text-aura-green">
            <Check size={16} aria-hidden /> Vous participez
          </span>
          {lienBillet && (
            <Link href={lienBillet} className="text-sm font-semibold text-aura-navy underline underline-offset-2">
              Voir mon billet
            </Link>
          )}
          <button type="submit" disabled={enCours} className="text-sm text-black/60 underline hover:text-aura-red disabled:opacity-50">
            {enCours ? "…" : "Annuler ma participation"}
          </button>
        </>
      ) : (
        <button
          type="submit"
          disabled={enCours}
          className="rounded-full bg-aura-navy px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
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
