"use client";

import { useActionState, type FormEvent, type ReactNode } from "react";
import type { EtatFormulaire } from "@/lib/contenu";

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>;
  children?: ReactNode;
  libelleBouton: string;
  libelleEnCours?: string;
  /** Si fourni, une confirmation est demandée avant l'envoi. */
  confirmation?: string;
  variante?: "principal" | "danger" | "lien" | "lien-danger";
  className?: string;
  classeBouton?: string;
};

const CLASSES_BOUTON = {
  principal:
    "inline-flex items-center justify-center rounded-md bg-aura-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50",
  danger:
    "inline-flex items-center justify-center rounded-md bg-aura-red px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50",
  lien: "text-sm font-medium text-aura-navy underline underline-offset-2 hover:text-aura-red disabled:opacity-50",
  "lien-danger": "text-sm font-medium text-aura-red underline underline-offset-2 hover:opacity-80 disabled:opacity-50",
};

/** Formulaire relié à une server action, avec état d'envoi et message d'erreur/succès. */
export function FormulaireAction({
  action,
  children,
  libelleBouton,
  libelleEnCours = "Enregistrement…",
  confirmation,
  variante = "principal",
  className,
  classeBouton,
}: Props) {
  const [etat, formAction, enCours] = useActionState(action, undefined);

  function surEnvoi(e: FormEvent<HTMLFormElement>) {
    if (confirmation && !window.confirm(confirmation)) e.preventDefault();
  }

  return (
    <form action={formAction} onSubmit={surEnvoi} className={className}>
      {children}
      <div className={classeBouton}>
        <button type="submit" disabled={enCours} className={CLASSES_BOUTON[variante]}>
          {enCours ? libelleEnCours : libelleBouton}
        </button>
        {etat?.erreur && (
          <p role="alert" className="mt-2 text-sm text-aura-red">
            {etat.erreur}
          </p>
        )}
        {etat?.succes && (
          <p role="status" className="mt-2 text-sm text-aura-green">
            {etat.succes}
          </p>
        )}
      </div>
    </form>
  );
}
