"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FormulaireMotDePasse } from "./formulaire-mot-de-passe";

/**
 * Affiché par le layout de l'espace membres à la place de la page demandée tant que le
 * membre doit remplacer son mot de passe temporaire. Le contenu protégé n'est jamais rendu
 * côté serveur ; l'adresse est simplement ramenée à /membres/compte.
 */
export function ChangementObligatoire() {
  const chemin = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (chemin !== "/membres/compte") router.replace("/membres/compte");
  }, [chemin, router]);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-aura-navy">Choisissez votre mot de passe</h1>
      <p className="mt-4 border-l-4 border-aura-gold bg-aura-gold/10 px-4 py-3 text-sm text-black/80">
        Votre compte a été créé avec un mot de passe temporaire. Pour des raisons de sécurité, vous devez
        le remplacer avant d&rsquo;accéder à l&rsquo;espace membres.
      </p>
      <div className="mt-8">
        <FormulaireMotDePasse obligatoire />
      </div>
    </div>
  );
}
