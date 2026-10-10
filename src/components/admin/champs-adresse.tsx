"use client";

import { useId, useState } from "react";
import { PAYS, PAYS_CANADA, PROVINCES_CANADA } from "@/lib/adresse";
import { CLASSE_CHAMP, CLASSE_LIBELLE } from "./classes";

export type ValeursAdresse = {
  adresseLigne1?: string | null;
  adresseLigne2?: string | null;
  ville?: string | null;
  region?: string | null;
  codePostal?: string | null;
  pays?: string | null;
};

const FACULTATIF = <span className="font-normal text-black/60">(facultatif)</span>;

/**
 * Bloc d'adresse universel, à placer dans une grille à deux colonnes. Au Canada : province (liste) et code postal
 * canadien ; ailleurs : région libre et code postal libre.
 */
export function ChampsAdresse({ valeurs = {}, idPrefixe }: { valeurs?: ValeursAdresse; idPrefixe?: string }) {
  const genere = useId();
  const id = idPrefixe ?? genere;
  const [pays, setPays] = useState(valeurs.pays ?? "");
  const estCanada = pays === PAYS_CANADA;
  // Un pays enregistré avant l'ajout de la liste (saisie libre) reste sélectionnable.
  const paysHerite = valeurs.pays && !PAYS.includes(valeurs.pays) ? valeurs.pays : null;

  return (
    <fieldset className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
      <legend className="mb-3 text-sm font-semibold text-aura-navy">Adresse résidentielle {FACULTATIF}</legend>
      <p className="text-xs text-black/60 sm:col-span-2">
        Si vous renseignez la rue ou le code postal, l&rsquo;adresse doit être complète. Elle n&rsquo;est visible que des gestionnaires.
      </p>

      <div className="sm:col-span-2">
        <label htmlFor={`${id}-ligne1`} className={CLASSE_LIBELLE}>
          Adresse (numéro et rue)
        </label>
        <input
          id={`${id}-ligne1`}
          name="adresseLigne1"
          maxLength={150}
          autoComplete="address-line1"
          defaultValue={valeurs.adresseLigne1 ?? ""}
          className={CLASSE_CHAMP}
        />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor={`${id}-ligne2`} className={CLASSE_LIBELLE}>
          Appartement, bureau, boîte postale… {FACULTATIF}
        </label>
        <input
          id={`${id}-ligne2`}
          name="adresseLigne2"
          maxLength={150}
          autoComplete="address-line2"
          defaultValue={valeurs.adresseLigne2 ?? ""}
          className={CLASSE_CHAMP}
        />
      </div>

      <div>
        <label htmlFor={`${id}-pays`} className={CLASSE_LIBELLE}>
          Pays
        </label>
        <select
          id={`${id}-pays`}
          name="pays"
          value={pays}
          onChange={(e) => setPays(e.target.value)}
          autoComplete="country-name"
          className={CLASSE_CHAMP}
        >
          <option value="">— Choisir —</option>
          {paysHerite && <option value={paysHerite}>{paysHerite}</option>}
          {PAYS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div>
        {/* La clé réinitialise le champ quand on passe du Canada (liste) à un autre pays (texte libre). */}
        {estCanada ? (
          <>
            <label htmlFor={`${id}-region`} className={CLASSE_LIBELLE}>
              Province ou territoire
            </label>
            <select
              key="province"
              id={`${id}-region`}
              name="region"
              defaultValue={valeurs.region && valeurs.region in PROVINCES_CANADA ? valeurs.region : ""}
              autoComplete="address-level1"
              className={CLASSE_CHAMP}
            >
              <option value="">— Choisir —</option>
              {Object.entries(PROVINCES_CANADA).map(([code, nom]) => (
                <option key={code} value={code}>
                  {nom}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <label htmlFor={`${id}-region`} className={CLASSE_LIBELLE}>
              Région, État ou département {FACULTATIF}
            </label>
            <input
              key="region"
              id={`${id}-region`}
              name="region"
              maxLength={100}
              autoComplete="address-level1"
              defaultValue={valeurs.pays && valeurs.pays !== PAYS_CANADA ? (valeurs.region ?? "") : ""}
              className={CLASSE_CHAMP}
            />
          </>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-ville`} className={CLASSE_LIBELLE}>
          Ville
        </label>
        <input
          id={`${id}-ville`}
          name="ville"
          maxLength={100}
          autoComplete="address-level2"
          defaultValue={valeurs.ville ?? ""}
          className={CLASSE_CHAMP}
        />
      </div>

      <div>
        <label htmlFor={`${id}-cp`} className={CLASSE_LIBELLE}>
          Code postal {!estCanada && FACULTATIF}
        </label>
        <input
          id={`${id}-cp`}
          name="codePostal"
          maxLength={estCanada ? 7 : 20}
          placeholder={estCanada ? "G1A 1A1" : undefined}
          autoComplete="postal-code"
          autoCapitalize="characters"
          defaultValue={valeurs.codePostal ?? ""}
          className={CLASSE_CHAMP}
        />
      </div>
    </fieldset>
  );
}
