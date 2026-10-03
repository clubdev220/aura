"use client";

import { useActionState } from "react";
import { enregistrerCotisationAction } from "./actions";

type Props = {
  membreId: string;
  annee: number;
  montant: string;
  statut: "PAYEE" | "EN_ATTENTE" | "EN_RETARD";
};

export function FormulaireCotisation({ membreId, annee, montant, statut }: Props) {
  const [etat, formAction, enCours] = useActionState(enregistrerCotisationAction, undefined);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="membreId" value={membreId} />
      <input type="hidden" name="annee" value={annee} />
      <input
        name="montant"
        placeholder="Montant"
        inputMode="decimal"
        defaultValue={montant}
        className="w-24 rounded-md border border-black/20 px-2 py-1"
      />
      <select name="statut" defaultValue={statut} className="rounded-md border border-black/20 px-2 py-1">
        <option value="EN_ATTENTE">En attente</option>
        <option value="PAYEE">Payée</option>
        <option value="EN_RETARD">En retard</option>
      </select>
      <button type="submit" disabled={enCours} className="rounded-md bg-aura-navy px-3 py-1 text-white disabled:opacity-50">
        Enregistrer
      </button>
      {etat?.erreur && (
        <p role="alert" className="w-full text-xs text-aura-red">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
