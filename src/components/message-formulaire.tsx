/** Zone de message (succès / erreur) annoncée aux lecteurs d'écran. Toujours rendue pour que aria-live fonctionne. */
export function MessageFormulaire({ erreur, succes }: { erreur?: string; succes?: string }) {
  return (
    <div aria-live="polite" role="status">
      {erreur && (
        <p className="border-l-4 border-aura-red bg-aura-red/5 px-3 py-2 text-sm text-aura-red">{erreur}</p>
      )}
      {succes && (
        <p className="border-l-4 border-aura-green bg-aura-green/5 px-3 py-2 text-sm text-aura-green">{succes}</p>
      )}
    </div>
  );
}

export const classeChamp =
  "mt-1 w-full rounded-md border border-black/20 px-3 py-2 focus:border-aura-navy focus:outline-none focus:ring-2 focus:ring-aura-gold/60";
export const classeLibelle = "block text-sm font-medium text-aura-navy";
export const classeBouton =
  "rounded-md bg-aura-navy px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50";
