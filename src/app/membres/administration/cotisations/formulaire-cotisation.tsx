"use client";

import { useActionState } from "react";
import { genererCotisationsAction, enregistrerCotisationAction } from "./actions";

type Props = {
  membreId: string;
  annee: number;
  montant: string;
  statut: "PAYEE" | "EN_ATTENTE" | "EN_RETARD";
  modePaiement: string;
  datePaiement: string;
  reference: string;
  note: string;
  modes: { valeur: string; libelle: string }[];
  aujourdhui: string;
};

const champ = "w-full rounded-md border border-black/20 px-2 py-1.5 text-sm";
const libelle = "block text-xs font-medium text-black/60";

export function FormulaireCotisation(p: Props) {
  const [etat, formAction, enCours] = useActionState(enregistrerCotisationAction, undefined);

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-3">
      <input type="hidden" name="membreId" value={p.membreId} />
      <input type="hidden" name="annee" value={p.annee} />
      <label className={libelle}>
        Montant ($)
        <input name="montant" inputMode="decimal" defaultValue={p.montant} className={champ} />
      </label>
      <label className={libelle}>
        Statut
        <select name="statut" defaultValue={p.statut} className={champ}>
          <option value="EN_ATTENTE">En attente</option>
          <option value="PAYEE">Payée</option>
          <option value="EN_RETARD">En retard</option>
        </select>
      </label>
      <label className={libelle}>
        Mode de paiement
        <select name="modePaiement" defaultValue={p.modePaiement} className={champ}>
          <option value="">—</option>
          {p.modes.map((m) => (
            <option key={m.valeur} value={m.valeur}>
              {m.libelle}
            </option>
          ))}
        </select>
      </label>
      <label className={libelle}>
        Date du paiement
        <input type="date" name="datePaiement" max={p.aujourdhui} defaultValue={p.datePaiement || p.aujourdhui} className={champ} />
      </label>
      <label className={libelle}>
        Référence <span className="font-normal text-black/40">(n° Interac, chèque…)</span>
        <input name="reference" maxLength={100} defaultValue={p.reference} className={champ} />
      </label>
      <label className={libelle}>
        Note interne
        <input name="note" maxLength={500} defaultValue={p.note} className={champ} />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
        <button type="submit" disabled={enCours} className="rounded-md bg-aura-navy px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
        <p className="text-xs text-black/50">Pour « Payée » : mode et date obligatoires ; un numéro de reçu est attribué.</p>
      </div>
      <div aria-live="polite" className="sm:col-span-3">
        {etat?.erreur && <p role="alert" className="text-sm text-aura-red">{etat.erreur}</p>}
        {etat?.succes && <p role="status" className="text-sm text-aura-green">{etat.succes}</p>}
      </div>
    </form>
  );
}

export function BoutonGenerer({ annee, manquantes }: { annee: number; manquantes: number }) {
  const [etat, formAction, enCours] = useActionState(genererCotisationsAction, undefined);
  // Toujours monté par la page : le message de résultat reste visible après le rafraîchissement.
  if (manquantes === 0 && !etat) return null;
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm(`Créer ${manquantes} cotisation(s) ${annee} « En attente » pour les membres actifs qui n'en ont pas ?`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="annee" value={annee} />
      {manquantes > 0 && (
        <button type="submit" disabled={enCours} className="rounded-md border border-aura-navy px-3 py-1.5 text-sm font-semibold text-aura-navy hover:bg-aura-navy hover:text-white disabled:opacity-50">
          {enCours ? "Création…" : `Générer les cotisations ${annee} (${manquantes})`}
        </button>
      )}
      {etat?.erreur && <p role="alert" className="mt-1 text-xs text-aura-red">{etat.erreur}</p>}
      {etat?.succes && <p role="status" className="mt-1 text-xs text-aura-green">{etat.succes}</p>}
    </form>
  );
}
