"use client";

import { useActionState } from "react";
import { envoyerMessageContactAction } from "./actions";

const classeLibelle = "block text-xs font-semibold uppercase tracking-wide text-black/60";
const classeChamp =
  "mt-2 w-full border border-black/20 bg-white px-3 py-2.5 text-aura-navy focus:border-aura-navy focus:outline-none focus:ring-2 focus:ring-aura-gold/60";

export function FormulaireContact({ jetonFormulaire }: { jetonFormulaire: string }) {
  const [etat, action, enCours] = useActionState(envoyerMessageContactAction, undefined);
  const v = etat?.valeurs;

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="jeton_formulaire" value={jetonFormulaire} />

      {/* Champ piège pour les robots : masqué aux humains et aux lecteurs d'écran. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor="site_web">Ne pas remplir ce champ</label>
        <input id="site_web" name="site_web" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-nom" className={classeLibelle}>
            Nom
          </label>
          <input
            id="contact-nom"
            name="nom"
            autoComplete="name"
            required
            maxLength={100}
            defaultValue={v?.nom}
            className={classeChamp}
          />
        </div>
        <div>
          <label htmlFor="contact-courriel" className={classeLibelle}>
            Courriel
          </label>
          <input
            id="contact-courriel"
            name="courriel"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            defaultValue={v?.courriel}
            className={classeChamp}
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-sujet" className={classeLibelle}>
          Sujet
        </label>
        <input
          id="contact-sujet"
          name="sujet"
          required
          maxLength={150}
          defaultValue={v?.sujet}
          className={classeChamp}
        />
      </div>

      <div>
        <label htmlFor="contact-message" className={classeLibelle}>
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={7}
          defaultValue={v?.message}
          className={`${classeChamp} resize-y`}
        />
      </div>

      <div aria-live="polite" role="status">
        {etat?.erreur && (
          <p className="border-l-4 border-aura-red bg-aura-red/5 px-4 py-3 text-sm text-aura-red">{etat.erreur}</p>
        )}
        {etat?.succes && (
          <p className="border-l-4 border-aura-green bg-aura-green/5 px-4 py-3 text-sm text-aura-green">
            {etat.succes}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={enCours}
        className="bg-aura-navy px-6 py-3 text-sm font-semibold uppercase tracking-wide text-white transition hover:bg-aura-navy/90 focus:outline-none focus:ring-2 focus:ring-aura-gold focus:ring-offset-2 disabled:opacity-50"
      >
        {enCours ? "Envoi en cours..." : "Envoyer le message"}
      </button>
    </form>
  );
}
