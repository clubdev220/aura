"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Minus, Plus, Users } from "lucide-react";
import { formaterMontant, formaterPrix } from "@/lib/evenements";
import { inscrireEvenementAction } from "./actions";

type Formule = {
  id: string;
  libelle: string;
  prix: number;
  placesParFormule: number;
};

const classeLibelle = "block text-xs font-semibold uppercase tracking-wide text-aura-ink/55";
const classeChamp =
  "mt-2 w-full rounded-lg border border-aura-ink/15 bg-white px-3.5 py-2.5 text-aura-ink transition placeholder:text-aura-ink/35 focus:border-aura-maple/60 focus:outline-none focus:ring-2 focus:ring-aura-maple/15";

const MAX_PAR_FORMULE = 20;

/** Membre connecté : il s'inscrit avec son compte, ses coordonnées ne sont pas redemandées. */
type MembreConnecte = {
  prenom: string;
  nom: string;
  courriel: string;
  telephone: string;
  tarif: string;
  gratuit: boolean;
};

export function FormulaireInscription({
  evenementId,
  formules,
  jetonFormulaire,
  membre,
}: {
  evenementId: string;
  formules: Formule[];
  jetonFormulaire: string;
  membre?: MembreConnecte | null;
}) {
  const [etat, action, enCours] = useActionState(inscrireEvenementAction, undefined);
  const v = etat?.valeurs;
  const [quantites, setQuantites] = useState<Record<string, number>>({});

  const lignes = formules
    .map((f) => ({ ...f, quantite: quantites[f.id] ?? 0 }))
    .filter((f) => f.quantite > 0);
  const total = lignes.reduce((n, f) => n + f.prix * f.quantite, 0);
  const personnes = lignes.reduce((n, f) => n + f.quantite * f.placesParFormule, 0);

  function changerQuantite(id: string, delta: number) {
    setQuantites((q) => {
      const valeur = Math.max(0, Math.min(MAX_PAR_FORMULE, (q[id] ?? 0) + delta));
      return { ...q, [id]: valeur };
    });
  }

  if (etat?.succes) {
    return (
      <div role="status" className="rounded-2xl bg-neutral-50 p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-forest-dark">
          {etat.succes.paye ? "Inscription confirmée" : "Inscription enregistrée"}
        </p>
        <h3 className="font-display mt-2 text-2xl font-bold text-aura-ink">
          {etat.succes.paye ? "Merci, votre billet est prêt." : "Merci, votre place est réservée."}
        </h3>
        <p className="mt-3 text-aura-ink/70">{etat.succes.message}</p>
        {etat.succes.recapitulatif.length > 0 && (
          <ul className="mt-5 space-y-1 text-sm text-aura-ink/80">
            {etat.succes.recapitulatif.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        )}
        <p className="mt-4 font-display text-lg font-bold text-aura-maple">
          Total : {formaterMontant(etat.succes.total)}
        </p>

        <div className="mt-5 rounded-lg bg-white px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-aura-ink/55">Code de votre billet</p>
          <p className="mt-1 font-mono text-xl font-bold tracking-[0.12em] text-aura-ink">{etat.succes.code}</p>
        </div>

        {!etat.succes.paye && etat.succes.instructions && (
          <div className="mt-5 rounded-lg bg-aura-honey/15 px-4 py-3 text-sm leading-relaxed text-aura-ink/80">
            <p className="font-semibold text-aura-ink">Modalités de paiement</p>
            <p className="mt-1 whitespace-pre-line">{etat.succes.instructions}</p>
            <p className="mt-2 text-xs text-aura-ink/60">
              Votre billet avec code QR deviendra valable dès que L&rsquo;AURA aura confirmé le paiement.
            </p>
          </div>
        )}

        <Link
          href={etat.succes.urlBillet}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-aura-maple px-6 py-3 text-sm font-semibold text-white transition hover:bg-aura-maple-dark focus:outline-none focus:ring-2 focus:ring-aura-maple focus:ring-offset-2"
        >
          Voir mon billet
        </Link>

        <p className="mt-4 text-sm text-aura-ink/60">
          Un courriel récapitulatif vous a été envoyé. Pour toute question, écrivez-nous à{" "}
          <a href="mailto:contact@laura-ca.com" className="font-semibold text-aura-maple underline">
            contact@laura-ca.com
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="evenementId" value={evenementId} />
      <input type="hidden" name="jeton_formulaire" value={jetonFormulaire} />

      {/* Champ piège pour les robots : masqué aux humains et aux lecteurs d'écran. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor="site_web">Ne pas remplir ce champ</label>
        <input id="site_web" name="site_web" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <fieldset>
        <legend className="font-display text-xl font-bold text-aura-ink">1. Choisissez vos formules</legend>
        <p className="mt-1 text-sm text-aura-ink/60">
          Indiquez le nombre de formules souhaitées. Le total se met à jour automatiquement.
        </p>

        <div className="mt-5 space-y-3">
          {formules.map((f) => {
            const quantite = quantites[f.id] ?? 0;
            return (
              <div
                key={f.id}
                className={`flex flex-col gap-4 rounded-xl p-4 transition sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
                  quantite > 0 ? "bg-aura-honey/15" : "bg-neutral-50"
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-aura-ink">{f.libelle}</p>
                  <p className="mt-0.5 text-sm text-aura-ink/60">
                    {formaterPrix(f.prix)}
                    {f.placesParFormule > 1 ? ` · ${f.placesParFormule} personnes` : " · 1 personne"}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded-full border border-aura-ink/15 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => changerQuantite(f.id, -1)}
                      disabled={quantite === 0}
                      aria-label={`Retirer une formule « ${f.libelle} »`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-aura-ink/70 transition hover:bg-neutral-100 hover:text-aura-maple focus:outline-none focus-visible:ring-2 focus-visible:ring-aura-maple/40 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-aura-ink/70"
                    >
                      <Minus size={15} aria-hidden />
                    </button>
                    <input
                      type="number"
                      name={`quantite_${f.id}`}
                      min={0}
                      max={MAX_PAR_FORMULE}
                      step={1}
                      value={quantite}
                      aria-label={`Quantité pour ${f.libelle}`}
                      onChange={(e) =>
                        setQuantites((q) => ({
                          ...q,
                          [f.id]: Math.max(0, Math.min(MAX_PAR_FORMULE, Number(e.target.value) || 0)),
                        }))
                      }
                      className="h-8 w-11 appearance-none border-0 bg-transparent text-center text-sm font-semibold text-aura-ink focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => changerQuantite(f.id, 1)}
                      disabled={quantite >= MAX_PAR_FORMULE}
                      aria-label={`Ajouter une formule « ${f.libelle} »`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-aura-ink/70 transition hover:bg-neutral-100 hover:text-aura-maple focus:outline-none focus-visible:ring-2 focus-visible:ring-aura-maple/40 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-aura-ink/70"
                    >
                      <Plus size={15} aria-hidden />
                    </button>
                  </div>
                  <p className="w-24 text-right text-sm font-semibold text-aura-ink">
                    {quantite === 0 ? "—" : formaterMontant(f.prix * quantite)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-aura-ink px-5 py-4 text-white">
          <p className="inline-flex items-center gap-2 text-sm text-white/75">
            <Users size={16} className="text-aura-honey" aria-hidden />
            {personnes === 0 ? "Aucune place sélectionnée" : `${personnes} personne${personnes > 1 ? "s" : ""}`}
          </p>
          <p className="font-display text-xl font-bold text-aura-honey">Total : {formaterMontant(total)}</p>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-aura-ink/55">
          {membre?.gratuit
            ? "En tant que membre du conseil d’administration, votre inscription est gratuite : votre billet avec code QR vous est envoyé aussitôt."
            : "Après votre inscription, un membre de l’équipe de L’AURA vous contactera pour le paiement par virement Interac. Votre billet avec code QR vous est transmis dès que le paiement est confirmé."}
        </p>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-xl font-bold text-aura-ink">2. Vos coordonnées</legend>
        {membre ? (
          <div className="rounded-xl bg-neutral-50 p-4 text-sm text-aura-ink/75">
            <p>
              Vous vous inscrivez avec votre compte membre :{" "}
              <span className="font-semibold text-aura-ink">
                {membre.prenom} {membre.nom}
              </span>{" "}
              ({membre.courriel}).
            </p>
            <p className="mt-1">
              Tarif appliqué : <span className="font-semibold text-aura-ink">{membre.tarif}</span>
            </p>
          </div>
        ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="inscription-prenom" className={classeLibelle}>
              Prénom
            </label>
            <input
              id="inscription-prenom"
              name="prenom"
              autoComplete="given-name"
              required
              maxLength={100}
              defaultValue={v?.prenom}
              className={classeChamp}
            />
          </div>
          <div>
            <label htmlFor="inscription-nom" className={classeLibelle}>
              Nom
            </label>
            <input
              id="inscription-nom"
              name="nom"
              autoComplete="family-name"
              required
              maxLength={100}
              defaultValue={v?.nom}
              className={classeChamp}
            />
          </div>
          <div>
            <label htmlFor="inscription-courriel" className={classeLibelle}>
              Courriel
            </label>
            <input
              id="inscription-courriel"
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
        )}
        <div className="sm:w-1/2">
          <label htmlFor="inscription-telephone" className={classeLibelle}>
            Téléphone <span className="font-normal normal-case tracking-normal text-aura-ink/40">(facultatif)</span>
          </label>
          <input
            id="inscription-telephone"
            name="telephone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            defaultValue={v?.telephone ?? membre?.telephone}
            className={classeChamp}
          />
        </div>
        <div>
          <label htmlFor="inscription-message" className={classeLibelle}>
            Message ou précision{" "}
            <span className="font-normal normal-case tracking-normal text-aura-ink/40">(facultatif)</span>
          </label>
          <textarea
            id="inscription-message"
            name="message"
            rows={4}
            maxLength={1000}
            defaultValue={v?.message}
            placeholder="Allergies, besoins particuliers, noms des enfants…"
            className={`${classeChamp} resize-y`}
          />
        </div>
      </fieldset>

      {!membre && (
        <label className="flex gap-3 rounded-xl bg-neutral-50 p-4 text-sm leading-relaxed text-aura-ink/75">
          <input type="checkbox" name="consentement" value="oui" required className="mt-0.5 h-4 w-4 shrink-0 accent-aura-maple" />
          <span>
            J&rsquo;accepte que L&rsquo;AURA conserve ces renseignements pour gérer mon inscription et me contacter au sujet
            de l&rsquo;événement. Ils ne sont jamais transmis à des tiers.
          </span>
        </label>
      )}

      <div aria-live="polite" role="status">
        {etat?.erreur && (
          <p className="rounded-lg bg-aura-red/10 px-4 py-3 text-sm text-aura-red">
            {etat.erreur}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={enCours || personnes === 0}
        className="inline-flex items-center gap-2 rounded-full bg-aura-maple px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-aura-maple-dark focus:outline-none focus:ring-2 focus:ring-aura-maple focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {enCours ? "Inscription en cours…" : "Confirmer mon inscription"}
      </button>
    </form>
  );
}
