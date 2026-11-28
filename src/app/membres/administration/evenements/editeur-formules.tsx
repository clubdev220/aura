"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { ModeInscription } from "@/generated/prisma/client";
import { DESCRIPTIONS_MODE_INSCRIPTION, LIBELLES_MODE_INSCRIPTION, ouvertAuxMembres } from "@/lib/evenements";

export type FormuleEditable = {
  id?: string;
  libelle: string;
  prix: string;
  prixMembre: string;
  placesParFormule: string;
  actif: boolean;
  /** La formule a déjà des inscriptions : elle peut être désactivée, pas supprimée. */
  utilisee?: boolean;
};

const MODES: ModeInscription[] = ["AUCUNE", "MEMBRES", "MEMBRES_ET_PUBLIC", "PUBLIC"];

const CHAMP =
  "w-full rounded-md border border-black/20 bg-white px-2 py-1.5 text-sm focus:border-aura-navy focus:outline-none focus:ring-1 focus:ring-aura-navy";

const nouvelleFormule = (): FormuleEditable => ({ libelle: "", prix: "", prixMembre: "", placesParFormule: "1", actif: true });

/**
 * Mode d'inscription et tableau des formules (prix public, prix membre, personnes par formule).
 * Les formules sont envoyées au serveur en JSON dans le champ caché « formules ».
 */
export function EditeurInscriptions({
  modeInitial,
  formulesInitiales,
}: {
  modeInitial: ModeInscription;
  formulesInitiales: FormuleEditable[];
}) {
  const [mode, setMode] = useState<ModeInscription>(modeInitial);
  const [formules, setFormules] = useState<FormuleEditable[]>(formulesInitiales);
  const tarifsMembres = ouvertAuxMembres(mode);

  const modifier = (i: number, champ: keyof FormuleEditable, valeur: string | boolean) =>
    setFormules((liste) => liste.map((f, k) => (k === i ? { ...f, [champ]: valeur } : f)));
  const deplacer = (i: number, sens: -1 | 1) =>
    setFormules((liste) => {
      const j = i + sens;
      if (j < 0 || j >= liste.length) return liste;
      const copie = [...liste];
      [copie[i], copie[j]] = [copie[j], copie[i]];
      return copie;
    });
  const retirer = (i: number) => setFormules((liste) => liste.filter((_, k) => k !== i));

  const json = JSON.stringify(
    formules.map((f) => ({
      id: f.id,
      libelle: f.libelle,
      prix: f.prix,
      prixMembre: f.prixMembre,
      placesParFormule: Number(f.placesParFormule || "1"),
      actif: f.actif,
    })),
  );

  return (
    <div className="space-y-5">
      <input type="hidden" name="formules" value={json} />

      <div>
        <p className="text-sm font-medium text-aura-navy">Qui peut s&rsquo;inscrire ?</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {MODES.map((m) => (
            <label
              key={m}
              className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm transition ${
                mode === m ? "border-aura-navy bg-aura-navy/5" : "border-black/15 hover:border-black/30"
              }`}
            >
              <input
                type="radio"
                name="modeInscription"
                value={m}
                checked={mode === m}
                onChange={() => setMode(m)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-aura-navy"
              />
              <span>
                <span className="block font-semibold text-aura-navy">{LIBELLES_MODE_INSCRIPTION[m]}</span>
                <span className="mt-0.5 block text-xs text-black/60">{DESCRIPTIONS_MODE_INSCRIPTION[m]}</span>
              </span>
            </label>
          ))}
        </div>
        {mode === "MEMBRES" && (
          <p className="mt-2 text-xs text-black/55">
            Sans formule, les membres s&rsquo;inscrivent gratuitement avec le bouton « Je participe ». Avec des formules, ils
            réservent leurs places et reçoivent un billet QR.
          </p>
        )}
      </div>

      {mode !== "AUCUNE" && (
        <div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-aura-navy">Formules et tarifs</p>
              <p className="text-xs text-black/55">
                {tarifsMembres
                  ? "Prix membre vide = même prix que le public. Les membres du conseil d’administration ne paient pas."
                  : "Seul le prix public s’applique dans ce mode."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormules((l) => [...l, nouvelleFormule()])}
              className="inline-flex items-center gap-1.5 rounded-md border border-aura-navy px-3 py-1.5 text-xs font-semibold text-aura-navy hover:bg-aura-navy hover:text-white"
            >
              <Plus size={14} aria-hidden /> Ajouter une formule
            </button>
          </div>

          {formules.length === 0 ? (
            <p className="mt-3 rounded-md bg-black/5 px-3 py-4 text-center text-sm text-black/60">
              Aucune formule pour l&rsquo;instant.
              {mode === "MEMBRES" ? " Les membres pourront s’inscrire gratuitement (« Je participe »)." : " Ajoutez-en au moins une."}
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-black/55">
                    <th className="pb-1 pr-2 font-medium">Libellé</th>
                    <th className="w-24 pb-1 pr-2 font-medium">Personnes</th>
                    <th className="w-28 pb-1 pr-2 font-medium">Prix public ($)</th>
                    {tarifsMembres && <th className="w-28 pb-1 pr-2 font-medium">Prix membre ($)</th>}
                    <th className="w-16 pb-1 pr-2 text-center font-medium">Active</th>
                    <th className="w-24 pb-1" />
                  </tr>
                </thead>
                <tbody>
                  {formules.map((f, i) => (
                    <tr key={f.id ?? `n${i}`} className={`align-top ${f.actif ? "" : "opacity-60"}`}>
                      <td className="py-1 pr-2">
                        <input
                          aria-label={`Libellé de la formule ${i + 1}`}
                          value={f.libelle}
                          maxLength={120}
                          placeholder="Ex. Forfait solo"
                          onChange={(e) => modifier(i, "libelle", e.target.value)}
                          className={CHAMP}
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <input
                          aria-label={`Personnes couvertes par la formule ${i + 1}`}
                          type="number"
                          min={1}
                          max={50}
                          value={f.placesParFormule}
                          onChange={(e) => modifier(i, "placesParFormule", e.target.value)}
                          className={CHAMP}
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <input
                          aria-label={`Prix public de la formule ${i + 1}`}
                          inputMode="decimal"
                          value={f.prix}
                          placeholder="0 = gratuit"
                          onChange={(e) => modifier(i, "prix", e.target.value)}
                          className={CHAMP}
                        />
                      </td>
                      {tarifsMembres && (
                        <td className="py-1 pr-2">
                          <input
                            aria-label={`Prix membre de la formule ${i + 1}`}
                            inputMode="decimal"
                            value={f.prixMembre}
                            placeholder="= public"
                            onChange={(e) => modifier(i, "prixMembre", e.target.value)}
                            className={CHAMP}
                          />
                        </td>
                      )}
                      <td className="py-1 pr-2 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Formule ${i + 1} active`}
                          checked={f.actif}
                          onChange={(e) => modifier(i, "actif", e.target.checked)}
                          className="mt-2 h-4 w-4 accent-aura-navy"
                        />
                      </td>
                      <td className="py-1">
                        <div className="flex items-center gap-1 pt-1">
                          <button
                            type="button"
                            onClick={() => deplacer(i, -1)}
                            disabled={i === 0}
                            aria-label="Monter"
                            className="rounded p-1 text-black/55 hover:bg-black/5 disabled:opacity-25"
                          >
                            <ArrowUp size={15} aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => deplacer(i, 1)}
                            disabled={i === formules.length - 1}
                            aria-label="Descendre"
                            className="rounded p-1 text-black/55 hover:bg-black/5 disabled:opacity-25"
                          >
                            <ArrowDown size={15} aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => (f.utilisee ? modifier(i, "actif", false) : retirer(i))}
                            aria-label={f.utilisee ? "Désactiver (déjà réservée)" : "Supprimer"}
                            title={f.utilisee ? "Déjà réservée : elle sera seulement désactivée" : "Supprimer"}
                            className="rounded p-1 text-aura-red hover:bg-aura-red/10"
                          >
                            <Trash2 size={15} aria-hidden />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-1 text-xs text-black/50">
                « Personnes » : nombre de places couvertes par une unité (ex. forfait couple = 2). Une formule déjà réservée
                ne peut qu&rsquo;être désactivée.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
