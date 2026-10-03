"use client";

import { useActionState } from "react";
import { MessageFormulaire, classeBouton } from "@/components/message-formulaire";
import { modifierPreferencesNotificationAction } from "./actions";

type Preferences = { notifEvenements: boolean; notifActualites: boolean; notifDocuments: boolean };

const CASES: { nom: keyof Preferences; libelle: string }[] = [
  { nom: "notifEvenements", libelle: "Nouveaux événements" },
  { nom: "notifActualites", libelle: "Nouvelles actualités" },
  { nom: "notifDocuments", libelle: "Nouveaux documents internes" },
];

export function FormulaireNotifications({ preferences }: { preferences: Preferences }) {
  const [etat, action, enCours] = useActionState(modifierPreferencesNotificationAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-aura-navy">Recevoir par courriel</legend>
        {CASES.map((c) => (
          <label key={c.nom} className="flex gap-3 text-sm text-black/80">
            <input type="checkbox" name={c.nom} value="oui" defaultChecked={preferences[c.nom]} className="mt-0.5 h-4 w-4 shrink-0 accent-aura-navy" />
            <span>{c.libelle}</span>
          </label>
        ))}
      </fieldset>
      <p className="text-xs text-black/50">
        Les courriels liés à votre compte (sécurité, statut), à vos cotisations et aux événements auxquels vous êtes inscrit(e) sont toujours envoyés.
      </p>
      <MessageFormulaire erreur={etat?.erreur} succes={etat?.succes} />
      <button type="submit" disabled={enCours} className={classeBouton}>
        {enCours ? "Enregistrement..." : "Enregistrer mes préférences"}
      </button>
    </form>
  );
}
