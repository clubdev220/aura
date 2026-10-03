"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { CLASSE_CHAMP, CLASSE_LIBELLE } from "@/components/admin/classes";

const TAILLE_MAX = 10 * 1024 * 1024;

export function FormulaireTeleversement({ extensions }: { extensions: string }) {
  const router = useRouter();
  const formulaire = useRef<HTMLFormElement>(null);
  const [enCours, setEnCours] = useState(false);
  const [etat, setEtat] = useState<{ erreur?: string; succes?: string }>({});

  async function surEnvoi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const donnees = new FormData(e.currentTarget);
    const fichier = donnees.get("fichier");
    if (fichier instanceof File && fichier.size > TAILLE_MAX) {
      setEtat({ erreur: "Le fichier dépasse la taille maximale de 10 Mo." });
      return;
    }
    setEnCours(true);
    setEtat({});
    try {
      const reponse = await fetch("/api/administration/documents", {
        method: "POST",
        body: donnees,
        headers: { Accept: "application/json" },
      });
      const corps = (await reponse.json().catch(() => ({}))) as { erreur?: string; succes?: string };
      if (!reponse.ok) {
        setEtat({ erreur: corps.erreur ?? "Le téléversement a échoué." });
      } else {
        setEtat({ succes: corps.succes ?? "Le document a été téléversé." });
        formulaire.current?.reset();
        router.refresh();
      }
    } catch {
      setEtat({ erreur: "Impossible de joindre le serveur. Vérifiez votre connexion." });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form
      ref={formulaire}
      action="/api/administration/documents"
      method="post"
      encType="multipart/form-data"
      onSubmit={surEnvoi}
      className="mt-6 grid gap-4 rounded-lg border border-black/10 p-5 sm:grid-cols-2"
    >
      <h2 className="font-semibold text-aura-navy sm:col-span-2">Téléverser un document</h2>
      <div className="sm:col-span-2">
        <label htmlFor="fichier" className={CLASSE_LIBELLE}>
          Fichier
        </label>
        <input
          id="fichier"
          name="fichier"
          type="file"
          required
          accept={extensions}
          className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-aura-navy file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
        />
        <p className="mt-1 text-xs text-black/50">
          PDF, images (PNG, JPEG, WebP), Word, Excel, PowerPoint ou OpenDocument — 10 Mo maximum.
        </p>
      </div>
      <div>
        <label htmlFor="titre" className={CLASSE_LIBELLE}>
          Titre <span className="font-normal text-black/50">(par défaut : nom du fichier)</span>
        </label>
        <input id="titre" name="titre" maxLength={200} className={CLASSE_CHAMP} />
      </div>
      <div>
        <label htmlFor="categorie" className={CLASSE_LIBELLE}>
          Catégorie <span className="font-normal text-black/50">(ex. Procès-verbaux)</span>
        </label>
        <input id="categorie" name="categorie" maxLength={80} className={CLASSE_CHAMP} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="description" className={CLASSE_LIBELLE}>
          Description <span className="font-normal text-black/50">(facultatif)</span>
        </label>
        <textarea id="description" name="description" rows={2} maxLength={1000} className={CLASSE_CHAMP} />
      </div>
      <div>
        <label htmlFor="visibilite" className={CLASSE_LIBELLE}>
          Visibilité
        </label>
        <select id="visibilite" name="visibilite" defaultValue="MEMBRES" className={CLASSE_CHAMP}>
          <option value="MEMBRES">Membres connectés</option>
          <option value="ADMIN">Équipe d&rsquo;administration</option>
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm text-black/70 sm:col-span-2">
        <input type="checkbox" name="notifier" value="oui" defaultChecked className="h-4 w-4 accent-aura-navy" />
        Avertir les membres par courriel (documents « Membres connectés »)
      </label>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={enCours}
          className="w-full rounded-md bg-aura-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {enCours ? "Téléversement…" : "Téléverser"}
        </button>
      </div>
      {(etat.erreur || etat.succes) && (
        <p role={etat.erreur ? "alert" : "status"} className={`text-sm sm:col-span-2 ${etat.erreur ? "text-aura-red" : "text-aura-green"}`}>
          {etat.erreur ?? etat.succes}
        </p>
      )}
    </form>
  );
}
