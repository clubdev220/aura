"use client";

import { useActionState } from "react";
import { modifierProfilAction } from "./actions";
import { MessageFormulaire, classeBouton, classeChamp, classeLibelle } from "@/components/message-formulaire";

type Profil = { prenom: string; nom: string; telephone: string | null };

export function FormulaireProfil({ profil }: { profil: Profil }) {
  const [etat, action, enCours] = useActionState(modifierProfilAction, undefined);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="prenom" className={classeLibelle}>
            Prénom
          </label>
          <input
            id="prenom"
            name="prenom"
            autoComplete="given-name"
            required
            maxLength={80}
            defaultValue={etat?.valeurs?.prenom ?? profil.prenom}
            className={classeChamp}
          />
        </div>
        <div>
          <label htmlFor="nom" className={classeLibelle}>
            Nom
          </label>
          <input
            id="nom"
            name="nom"
            autoComplete="family-name"
            required
            maxLength={80}
            defaultValue={etat?.valeurs?.nom ?? profil.nom}
            className={classeChamp}
          />
        </div>
      </div>
      <div>
        <label htmlFor="telephone" className={classeLibelle}>
          Téléphone <span className="font-normal text-black/60">(facultatif)</span>
        </label>
        <input
          id="telephone"
          name="telephone"
          type="tel"
          autoComplete="tel"
          maxLength={30}
          defaultValue={etat?.valeurs?.telephone ?? profil.telephone ?? ""}
          className={classeChamp}
        />
      </div>

      <MessageFormulaire erreur={etat?.erreur} succes={etat?.succes} />

      <button type="submit" disabled={enCours} className={classeBouton}>
        {enCours ? "Enregistrement..." : "Enregistrer le profil"}
      </button>
    </form>
  );
}
