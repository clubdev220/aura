"use client";

import { useActionState, useState } from "react";
import { DUREE_INVITATION_JOURS } from "@/lib/adhesion";
import { accepterDemandeAction, refuserDemandeAction, renvoyerInvitationAction, type EtatDecision } from "./actions";

const classeBouton = "rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50";

/** Affiche le lien d'accès une seule fois, avec un bouton pour le copier. */
function LienAcces({ etat }: { etat: EtatDecision }) {
  const [copie, setCopie] = useState(false);
  if (!etat?.lien) return null;
  return (
    <div className="mt-4 border border-aura-navy/20 bg-aura-navy/5 p-4 text-sm">
      <p className="font-semibold text-aura-navy">
        {etat.envoye ? "Le lien d'accès a été envoyé par courriel." : "Le courriel n'a pas pu partir (envoi non configuré) : transmettez ce lien au membre."}
      </p>
      <p className="mt-1 text-black/60">
        Valable {DUREE_INVITATION_JOURS} jours et utilisable une seule fois. Il ne sera plus affiché après avoir quitté cette page.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input readOnly value={etat.lien} aria-label="Lien d'accès" className="min-w-0 flex-1 rounded-md border border-black/20 bg-white px-3 py-2 font-mono text-xs" />
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(etat.lien!);
            setCopie(true);
          }}
          className={`${classeBouton} border border-aura-navy text-aura-navy hover:bg-aura-navy hover:text-white`}
        >
          {copie ? "Copié ✓" : "Copier le lien"}
        </button>
      </div>
    </div>
  );
}

function Messages({ etat }: { etat: EtatDecision }) {
  return (
    <div aria-live="polite">
      {etat?.erreur && (
        <p role="alert" className="mt-3 border-l-4 border-aura-red bg-aura-red/5 px-3 py-2 text-sm text-aura-red">
          {etat.erreur}
        </p>
      )}
      {etat?.succes && (
        <p role="status" className="mt-3 border-l-4 border-aura-green bg-aura-green/5 px-3 py-2 text-sm text-aura-green">
          {etat.succes}
        </p>
      )}
      <LienAcces etat={etat} />
    </div>
  );
}

/**
 * Toujours rendu au même endroit de la page, même une fois la demande traitée : après la décision,
 * la page est rafraîchie et ce composant conserve son état, ce qui laisse le lien d'accès affiché.
 */
export function DecisionDemande({ id, nom, enAttente }: { id: string; nom: string; enAttente: boolean }) {
  const [etatAccepter, accepter, enCoursA] = useActionState(accepterDemandeAction, undefined);
  const [etatRefuser, refuser, enCoursR] = useActionState(refuserDemandeAction, undefined);
  const traitee = !!etatAccepter?.succes || !!etatRefuser?.succes;

  if (!enAttente) {
    if (!traitee) return null;
    return <Messages etat={etatAccepter?.succes ? etatAccepter : etatRefuser} />;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        action={accepter}
        onSubmit={(e) => {
          if (!confirm(`Accepter la demande de ${nom} et créer son compte membre ?`)) e.preventDefault();
        }}
        className="rounded-lg border border-aura-green/30 p-5"
      >
        <input type="hidden" name="id" value={id} />
        <h2 className="font-semibold text-aura-green">Accepter</h2>
        <p className="mt-1 text-sm text-black/60">
          Le compte membre est créé, une cotisation de l&rsquo;année est ouverte « En attente » et un lien d&rsquo;accès est envoyé.
        </p>
        <button type="submit" disabled={enCoursA || traitee} className={`${classeBouton} mt-4 bg-aura-green text-white hover:opacity-90`}>
          {enCoursA ? "Création du compte…" : "Accepter la demande"}
        </button>
        <Messages etat={etatAccepter} />
      </form>

      <form action={refuser} className="rounded-lg border border-aura-red/30 p-5">
        <input type="hidden" name="id" value={id} />
        <h2 className="font-semibold text-aura-red">Refuser</h2>
        <label htmlFor="motif" className="mt-3 block text-sm font-medium text-aura-navy">
          Motif (conservé dans le dossier)
        </label>
        <textarea id="motif" name="motif" required minLength={5} maxLength={1000} rows={3} className="mt-1 w-full rounded-md border border-black/20 px-3 py-2 text-sm" />
        <label className="mt-2 flex items-center gap-2 text-sm text-black/70">
          <input type="checkbox" name="informer" value="oui" defaultChecked className="h-4 w-4 accent-aura-navy" />
          Informer la personne par courriel (le motif lui est communiqué)
        </label>
        <button type="submit" disabled={enCoursR || traitee} className={`${classeBouton} mt-4 border border-aura-red text-aura-red hover:bg-aura-red hover:text-white`}>
          {enCoursR ? "Enregistrement…" : "Refuser la demande"}
        </button>
        <Messages etat={etatRefuser} />
      </form>
    </div>
  );
}

export function BoutonInvitation({ membreId }: { membreId: string }) {
  const [etat, action, enCours] = useActionState(renvoyerInvitationAction, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="membreId" value={membreId} />
      <button type="submit" disabled={enCours} className={`${classeBouton} border border-aura-navy text-aura-navy hover:bg-aura-navy hover:text-white`}>
        {enCours ? "Création du lien…" : "Générer un lien d'accès"}
      </button>
      <Messages etat={etat} />
    </form>
  );
}
