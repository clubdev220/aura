"use client";

import { useActionState } from "react";
import { ChampsAdresse } from "@/components/admin/champs-adresse";
import { changerStatutMembreAction, creerMembreAction } from "./actions";

export function FormulaireCreationMembre() {
  const [etat, formAction, enCours] = useActionState(creerMembreAction, undefined);

  return (
    <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-2">
      <input name="prenom" placeholder="Prénom" required maxLength={100} className="rounded-md border border-black/20 px-3 py-2" />
      <input name="nom" placeholder="Nom" required maxLength={100} className="rounded-md border border-black/20 px-3 py-2" />
      <input
        name="email"
        type="email"
        placeholder="Courriel"
        required
        maxLength={254}
        className="rounded-md border border-black/20 px-3 py-2 sm:col-span-2"
      />
      <select name="categorie" className="rounded-md border border-black/20 px-3 py-2">
        <option value="ACTIF">Membre actif</option>
        <option value="FONDATEUR">Membre fondateur</option>
      </select>
      <input
        name="motDePasse"
        type="text"
        placeholder="Mot de passe temporaire (8+ caractères)"
        required
        minLength={8}
        maxLength={72}
        autoComplete="off"
        className="rounded-md border border-black/20 px-3 py-2"
      />
      {/* La plupart des membres résident au Québec : Canada et Québec sont présélectionnés. */}
      <ChampsAdresse idPrefixe="creation" valeurs={{ pays: "Canada", region: "QC" }} />
      {etat?.erreur && (
        <p role="alert" className="text-sm text-aura-red sm:col-span-2">
          {etat.erreur}
        </p>
      )}
      {etat?.succes && (
        <p role="status" className="text-sm text-aura-green sm:col-span-2">
          {etat.succes}
        </p>
      )}
      <button
        type="submit"
        disabled={enCours}
        className="rounded-md bg-aura-navy px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:col-span-2"
      >
        {enCours ? "Création..." : "Créer le membre"}
      </button>
    </form>
  );
}

export function BoutonStatutMembre({ membreId, statut }: { membreId: string; statut: "ACTIF" | "SUSPENDU" | "INACTIF" }) {
  const nouveauStatut = statut === "ACTIF" ? "SUSPENDU" : "ACTIF";
  const [etat, formAction, enCours] = useActionState(changerStatutMembreAction, undefined);

  return (
    <form action={formAction}>
      <input type="hidden" name="membreId" value={membreId} />
      <input type="hidden" name="statut" value={nouveauStatut} />
      <button disabled={enCours} className="text-aura-navy underline disabled:opacity-50">
        {statut === "ACTIF" ? "Suspendre" : "Réactiver"}
      </button>
      {etat?.erreur && (
        <p role="alert" className="mt-1 text-xs text-aura-red">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
