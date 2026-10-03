"use client";

import { useActionState, useState } from "react";
import { CATEGORIES_COTISATION, DOCUMENTS_ADHESION, ORDRE_CATEGORIES } from "@/lib/adhesion";
import { demanderAdhesionAction } from "./actions";

const classeLibelle = "block text-xs font-semibold uppercase tracking-wide text-black/60";
const classeChamp =
  "mt-2 w-full border border-black/20 bg-white px-3 py-2.5 text-aura-navy focus:border-aura-navy focus:outline-none focus:ring-2 focus:ring-aura-gold/60";

function Champ({
  id,
  libelle,
  facultatif,
  ...props
}: { id: string; libelle: string; facultatif?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className={classeLibelle}>
        {libelle} {facultatif && <span className="font-normal normal-case tracking-normal text-black/50">(facultatif)</span>}
      </label>
      <input id={id} name={id} required={!facultatif} className={classeChamp} {...props} />
    </div>
  );
}

export function FormulaireAdhesion({ jetonFormulaire }: { jetonFormulaire: string }) {
  const [etat, action, enCours] = useActionState(demanderAdhesionAction, undefined);
  const v = etat?.valeurs;
  const [categorie, setCategorie] = useState(v?.categorie ?? "");
  const organisationRequise = categorie !== "" && CATEGORIES_COTISATION[categorie as keyof typeof CATEGORIES_COTISATION]?.organisationRequise;

  if (etat?.succes) {
    return (
      <div role="status" className="border-l-4 border-aura-green bg-aura-green/5 px-6 py-6">
        <h3 className="font-display text-xl font-bold text-aura-navy">Merci, votre demande a bien été reçue.</h3>
        <p className="mt-3 text-black/70">
          Elle sera étudiée par le conseil d&rsquo;administration de L&rsquo;AURA. Un accusé de réception vous a été envoyé par courriel.
        </p>
        <p className="mt-3 whitespace-pre-line text-black/70">{etat.succes.instructions}</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="jeton_formulaire" value={jetonFormulaire} />
      {/* Champ piège pour les robots : masqué aux humains et aux lecteurs d'écran. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor="site_web">Ne pas remplir ce champ</label>
        <input id="site_web" name="site_web" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <fieldset className="space-y-6">
        <legend className="font-display text-xl font-bold text-aura-navy">1. Vos coordonnées</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Champ id="prenom" libelle="Prénom" autoComplete="given-name" maxLength={100} defaultValue={v?.prenom} />
          <Champ id="nom" libelle="Nom" autoComplete="family-name" maxLength={100} defaultValue={v?.nom} />
          <Champ id="courriel" libelle="Courriel" type="email" autoComplete="email" maxLength={254} defaultValue={v?.courriel} />
          <Champ id="telephone" libelle="Téléphone" facultatif type="tel" autoComplete="tel" maxLength={30} defaultValue={v?.telephone} />
          <Champ id="ville" libelle="Ville" autoComplete="address-level2" maxLength={100} defaultValue={v?.ville} />
          <Champ id="pays" libelle="Pays" autoComplete="country-name" maxLength={100} defaultValue={v?.pays ?? "Canada"} />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold text-aura-navy">2. Catégorie de cotisation annuelle</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {ORDRE_CATEGORIES.map((c) => {
            const info = CATEGORIES_COTISATION[c];
            return (
              <label
                key={c}
                className="flex cursor-pointer flex-col border border-black/15 p-4 transition-colors has-[:checked]:border-aura-navy has-[:checked]:bg-aura-navy/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-aura-gold"
              >
                <span className="flex items-start gap-2">
                  <input
                    type="radio"
                    name="categorie"
                    value={c}
                    required
                    defaultChecked={v?.categorie === c}
                    onChange={() => setCategorie(c)}
                    className="mt-1 h-4 w-4 shrink-0 accent-aura-navy"
                  />
                  <span className="font-semibold text-aura-navy">{info.libelle}</span>
                </span>
                <span className="font-display mt-2 text-2xl font-bold text-aura-navy">{info.montantTexte}</span>
                <span className="mt-1 text-xs text-black/60">par année{info.precision ? ` · ${info.precision}` : ""}</span>
              </label>
            );
          })}
        </div>
        <Champ
          id="organisation"
          libelle="Entreprise, profession ou organisation"
          facultatif={!organisationRequise}
          maxLength={150}
          defaultValue={v?.organisation}
        />
        <div>
          <label htmlFor="motivation" className={classeLibelle}>
            Votre motivation
          </label>
          <p className="mt-1 text-sm text-black/60">
            Pourquoi souhaitez-vous rejoindre L&rsquo;AURA et comment aimeriez-vous contribuer au codéveloppement ?
          </p>
          <textarea
            id="motivation"
            name="motivation"
            required
            minLength={20}
            maxLength={3000}
            rows={5}
            defaultValue={v?.motivation}
            className={`${classeChamp} resize-y`}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold text-aura-navy">3. Engagements</legend>
        <label className="flex gap-3 text-sm text-black/80">
          <input type="checkbox" name="accepte_convention" value="oui" required className="mt-0.5 h-4 w-4 shrink-0 accent-aura-navy" />
          <span>
            J&rsquo;ai lu et j&rsquo;accepte la{" "}
            <a href={DOCUMENTS_ADHESION.convention.url} target="_blank" rel="noopener" className="font-semibold text-aura-navy underline">
              {DOCUMENTS_ADHESION.convention.titre}
            </a>{" "}
            : neutralité et indépendance, éthique et intégrité, esprit de codéveloppement, et paiement de la cotisation annuelle.
          </span>
        </label>
        <label className="flex gap-3 text-sm text-black/80">
          <input type="checkbox" name="accepte_charte" value="oui" required className="mt-0.5 h-4 w-4 shrink-0 accent-aura-navy" />
          <span>
            J&rsquo;ai lu et j&rsquo;accepte la{" "}
            <a href={DOCUMENTS_ADHESION.charte.url} target="_blank" rel="noopener" className="font-semibold text-aura-navy underline">
              {DOCUMENTS_ADHESION.charte.titre}
            </a>{" "}
            et m&rsquo;engage à respecter la confidentialité des membres, des projets et des échanges internes de L&rsquo;AURA.
          </span>
        </label>
        <label className="flex gap-3 text-sm text-black/80">
          <input type="checkbox" name="consentement" value="oui" required className="mt-0.5 h-4 w-4 shrink-0 accent-aura-navy" />
          <span>
            Je consens à ce que L&rsquo;AURA conserve les renseignements de ce formulaire pour étudier ma demande et, si elle est
            acceptée, pour tenir le registre des membres. Ils ne sont jamais transmis à des tiers.
          </span>
        </label>
        <div className="max-w-md">
          <Champ
            id="signature"
            libelle="Signature : votre prénom et votre nom"
            autoComplete="name"
            maxLength={200}
            defaultValue={v?.signature}
            placeholder="Lu et approuvé — Prénom Nom"
          />
          <p className="mt-1 text-xs text-black/50">Votre nom saisi ici vaut signature électronique de la convention et de la charte.</p>
        </div>
      </fieldset>

      <div aria-live="polite" role="status">
        {etat?.erreur && <p className="border-l-4 border-aura-red bg-aura-red/5 px-4 py-3 text-sm text-aura-red">{etat.erreur}</p>}
      </div>

      <button
        type="submit"
        disabled={enCours}
        className="bg-aura-gold px-7 py-3 text-sm font-semibold uppercase tracking-wide text-aura-navy transition hover:bg-aura-gold/90 focus:outline-none focus:ring-2 focus:ring-aura-navy focus:ring-offset-2 disabled:opacity-50"
      >
        {enCours ? "Envoi en cours…" : "Envoyer ma demande d’adhésion"}
      </button>
    </form>
  );
}
