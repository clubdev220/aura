"use client";

import { useRef, useState } from "react";
import { ImageUp, Trash2 } from "lucide-react";

/**
 * Choix d'une image depuis l'ordinateur : téléversement immédiat, aperçu, puis l'adresse obtenue
 * est envoyée avec le formulaire de l'événement (champ caché).
 */
export function ChampImage({
  nom,
  libelle,
  aide,
  valeurInitiale,
}: {
  nom: string;
  libelle: string;
  aide: string;
  valeurInitiale: string;
}) {
  const [url, setUrl] = useState(valeurInitiale);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const entree = useRef<HTMLInputElement>(null);

  async function televerser(fichier: File) {
    setErreur(null);
    if (fichier.size > 8 * 1024 * 1024) {
      setErreur("L'image dépasse 8 Mo : réduisez-la avant de la téléverser.");
      return;
    }
    setEnCours(true);
    try {
      const donnees = new FormData();
      donnees.append("fichier", fichier);
      const reponse = await fetch("/api/administration/images", { method: "POST", body: donnees });
      const resultat = (await reponse.json().catch(() => ({}))) as { url?: string; erreur?: string };
      if (!reponse.ok || !resultat.url) setErreur(resultat.erreur ?? "Le téléversement a échoué. Réessayez.");
      else setUrl(resultat.url);
    } catch {
      setErreur("Le téléversement a échoué. Vérifiez votre connexion puis réessayez.");
    } finally {
      setEnCours(false);
      if (entree.current) entree.current.value = "";
    }
  }

  return (
    <div>
      <p className="block text-sm font-medium text-aura-navy">
        {libelle} <span className="font-normal text-black/50">(facultatif)</span>
      </p>
      <input type="hidden" name={nom} value={url} />
      <div className="mt-2 flex flex-wrap items-start gap-4">
        <div className="flex h-36 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border border-black/15 bg-black/[0.03]">
          {url ? (
            // Aperçu simple : l'image vient d'être téléversée ou est déjà enregistrée.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={`Aperçu : ${libelle}`} className="h-full w-full object-cover" />
          ) : (
            <span className="px-2 text-center text-xs text-black/40">Aucune image</span>
          )}
        </div>
        <div className="space-y-2">
          <input
            ref={entree}
            id={`fichier-${nom}`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const fichier = e.target.files?.[0];
              if (fichier) void televerser(fichier);
            }}
          />
          <label
            htmlFor={`fichier-${nom}`}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-md border border-aura-navy px-3 py-1.5 text-sm font-semibold text-aura-navy hover:bg-aura-navy hover:text-white ${enCours ? "pointer-events-none opacity-50" : ""}`}
          >
            <ImageUp size={16} aria-hidden />
            {enCours ? "Téléversement…" : url ? "Remplacer l’image" : "Choisir une image"}
          </label>
          {url && !enCours && (
            <button
              type="button"
              onClick={() => setUrl("")}
              className="ml-3 inline-flex items-center gap-1 text-sm text-aura-red underline underline-offset-2"
            >
              <Trash2 size={14} aria-hidden /> Retirer
            </button>
          )}
          <p className="max-w-sm text-xs text-black/50">{aide} JPG, PNG ou WebP, 8 Mo au maximum.</p>
          {erreur && (
            <p role="alert" className="text-sm text-aura-red">
              {erreur}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
