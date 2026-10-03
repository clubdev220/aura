import Link from "next/link";
import type { ReactNode } from "react";
import { MESSAGES_FLASH } from "@/lib/contenu";

export { CLASSE_CHAMP, CLASSE_LIBELLE } from "./classes";

/** Bandeau de confirmation affiché après une redirection `?message=<code>`. */
export function MessageFlash({ code }: { code?: string | string[] }) {
  const cle = Array.isArray(code) ? code[0] : code;
  const texte = cle ? MESSAGES_FLASH[cle] : undefined;
  if (!texte) return null;
  return (
    <p role="status" className="mt-6 border-l-4 border-aura-green bg-aura-green/5 px-4 py-3 text-sm text-aura-green">
      {texte}
    </p>
  );
}

const ERREURS_FLASH: Record<string, string> = {
  televersement: "Le téléversement a échoué : vérifiez le type (liste autorisée) et la taille (10 Mo max) du fichier.",
};

/** Bandeau d'erreur affiché après une redirection `?erreur=<code>`. */
export function ErreurFlash({ code }: { code?: string | string[] }) {
  const cle = Array.isArray(code) ? code[0] : code;
  const texte = cle ? ERREURS_FLASH[cle] : undefined;
  if (!texte) return null;
  return (
    <p role="alert" className="mt-6 border-l-4 border-aura-red bg-aura-red/5 px-4 py-3 text-sm text-aura-red">
      {texte}
    </p>
  );
}

export function EnTeteAdmin({
  titre,
  description,
  action,
}: {
  titre: string;
  description?: string;
  action?: { href: string; libelle: string };
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-aura-navy">{titre}</h1>
        {description && <p className="mt-1 text-sm text-black/60">{description}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-aura-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          {action.libelle}
        </Link>
      )}
    </div>
  );
}

export function EtatVide({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <div className="mt-6 border border-dashed border-black/20 px-6 py-14 text-center">
      <p className="font-display text-lg text-black/60">{titre}</p>
      {children && <div className="mt-2 text-sm text-black/60">{children}</div>}
    </div>
  );
}

export function Pastille({ couleur, children }: { couleur: "vert" | "or" | "rouge" | "gris" | "navy"; children: ReactNode }) {
  const classes = {
    vert: "border-aura-green/30 bg-aura-green/10 text-aura-green",
    or: "border-aura-gold/40 bg-aura-gold/15 text-[#7a5a00]",
    rouge: "border-aura-red/30 bg-aura-red/10 text-aura-red",
    gris: "border-black/15 bg-black/5 text-black/60",
    navy: "border-aura-navy/30 bg-aura-navy/10 text-aura-navy",
  }[couleur];
  return (
    <span className={`inline-block whitespace-nowrap rounded border px-2 py-0.5 text-xs font-semibold ${classes}`}>
      {children}
    </span>
  );
}

export function AccesRefuse() {
  return <p className="text-black/60">Vous n&rsquo;avez pas les droits nécessaires pour accéder à cette page.</p>;
}

/** Liens « Retour » discrets en haut des pages d'édition. */
export function LienRetour({ href, libelle }: { href: string; libelle: string }) {
  return (
    <Link href={href} className="text-sm text-black/60 hover:text-aura-navy">
      ← {libelle}
    </Link>
  );
}
