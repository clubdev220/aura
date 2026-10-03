import Link from "next/link";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, CLASSE_CHAMP, CLASSE_LIBELLE, EnTeteAdmin, EtatVide, MessageFlash, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { LIBELLES_POSTE, ORDRE_POSTES } from "@/lib/contenu";
import { formaterDate, versChampDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { attribuerPosteAction, modifierMandatAction, retirerPosteAction, terminerMandatAction } from "./actions";

export default async function AdminConseilPage({ searchParams }: PageProps<"/membres/administration/conseil">) {
  if (!(await sessionAvec("conseil.gerer"))) return <AccesRefuse />;
  const { message } = await searchParams;

  const [membres, roles] = await Promise.all([
    prisma.membre.findMany({ where: { statut: "ACTIF" }, orderBy: [{ nom: "asc" }, { prenom: "asc" }], select: { id: true, prenom: true, nom: true } }),
    prisma.roleCA.findMany({
      orderBy: { mandatDebut: "desc" },
      include: { membre: { select: { prenom: true, nom: true, statut: true, conseilNomPublic: true } } },
    }),
  ]);

  const maintenant = new Date();
  const etat = (r: (typeof roles)[number]) =>
    r.mandatDebut > maintenant ? "a-venir" : r.mandatFin && r.mandatFin < maintenant ? "termine" : "actif";
  const actifs = roles
    .filter((r) => etat(r) !== "termine")
    .sort((a, b) => ORDRE_POSTES.indexOf(a.poste) - ORDRE_POSTES.indexOf(b.poste));
  const termines = roles.filter((r) => etat(r) === "termine");

  return (
    <div>
      <EnTeteAdmin
        titre="Conseil d'administration"
        description="Attribuez les postes et suivez les mandats. Les mandats en cours figurent sur la page publique « Notre conseil » : le nom n'y est affiché qu'avec l'accord du dirigeant (Mon compte)."
      />
      <MessageFlash code={message} />

      <FormulaireAction
        action={attribuerPosteAction}
        libelleBouton="Attribuer le poste"
        className="mt-6 grid gap-4 rounded-lg border border-black/10 p-5 sm:grid-cols-2"
        classeBouton="sm:col-span-2"
      >
        <h2 className="font-semibold text-aura-navy sm:col-span-2">Attribuer un poste</h2>
        <div>
          <label htmlFor="membreId" className={CLASSE_LIBELLE}>
            Membre
          </label>
          <select id="membreId" name="membreId" required defaultValue="" className={CLASSE_CHAMP}>
            <option value="" disabled>
              Choisir un membre actif…
            </option>
            {membres.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nom}, {m.prenom}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="poste" className={CLASSE_LIBELLE}>
            Poste
          </label>
          <select id="poste" name="poste" required className={CLASSE_CHAMP}>
            {ORDRE_POSTES.map((p) => (
              <option key={p} value={p}>
                {LIBELLES_POSTE[p]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="mandatDebut" className={CLASSE_LIBELLE}>
            Début du mandat
          </label>
          <input id="mandatDebut" name="mandatDebut" type="date" required defaultValue={versChampDate(maintenant)} className={CLASSE_CHAMP} />
        </div>
        <div>
          <label htmlFor="mandatFin" className={CLASSE_LIBELLE}>
            Fin du mandat <span className="font-normal text-black/50">(facultatif)</span>
          </label>
          <input id="mandatFin" name="mandatFin" type="date" className={CLASSE_CHAMP} />
        </div>
      </FormulaireAction>

      <h2 className="mt-10 font-semibold text-aura-navy">Mandats en cours et à venir</h2>
      {actifs.length === 0 ? (
        <EtatVide titre="Aucun poste attribué pour le moment." />
      ) : (
        <ul className="mt-4 divide-y divide-black/10 border-y border-black/10">
          {actifs.map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-aura-navy">
                    {LIBELLES_POSTE[r.poste]} — {r.membre.prenom} {r.membre.nom}
                  </p>
                  <p className="text-xs text-black/50">
                    Depuis le {formaterDate(r.mandatDebut)}
                    {r.mandatFin ? ` · jusqu'au ${formaterDate(r.mandatFin)}` : " · sans date de fin"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {etat(r) === "a-venir" && <Pastille couleur="or">À venir</Pastille>}
                  {r.membre.statut !== "ACTIF" && <Pastille couleur="rouge">Membre inactif (masqué)</Pastille>}
                  {r.membre.statut === "ACTIF" &&
                    (r.membre.conseilNomPublic ? <Pastille couleur="vert">Nom public</Pastille> : <Pastille couleur="gris">Nom masqué (sans accord)</Pastille>)}
                </div>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-black/60 hover:text-aura-navy">Gérer le mandat</summary>
                <div className="mt-3 space-y-4 rounded-lg border border-black/10 p-4">
                  <FormulaireAction action={modifierMandatAction} libelleBouton="Mettre à jour les dates" className="grid gap-3 sm:grid-cols-2" classeBouton="sm:col-span-2">
                    <input type="hidden" name="id" value={r.id} />
                    <div>
                      <label htmlFor={`debut-${r.id}`} className={CLASSE_LIBELLE}>
                        Début
                      </label>
                      <input id={`debut-${r.id}`} name="mandatDebut" type="date" required defaultValue={versChampDate(r.mandatDebut)} className={CLASSE_CHAMP} />
                    </div>
                    <div>
                      <label htmlFor={`fin-${r.id}`} className={CLASSE_LIBELLE}>
                        Fin
                      </label>
                      <input id={`fin-${r.id}`} name="mandatFin" type="date" defaultValue={versChampDate(r.mandatFin)} className={CLASSE_CHAMP} />
                    </div>
                  </FormulaireAction>
                  <div className="flex flex-wrap gap-6">
                    <FormulaireAction
                      action={terminerMandatAction}
                      libelleBouton="Terminer le mandat aujourd'hui"
                      variante="lien"
                      confirmation={`Terminer aujourd'hui le mandat de ${r.membre.prenom} ${r.membre.nom} ?`}
                    >
                      <input type="hidden" name="id" value={r.id} />
                    </FormulaireAction>
                    <FormulaireAction
                      action={retirerPosteAction}
                      libelleBouton="Retirer (erreur de saisie)"
                      variante="lien-danger"
                      confirmation="Supprimer définitivement ce mandat de l'historique ?"
                    >
                      <input type="hidden" name="id" value={r.id} />
                    </FormulaireAction>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      {termines.length > 0 && (
        <>
          <h2 className="mt-10 font-semibold text-aura-navy">Historique des mandats</h2>
          <ul className="mt-4 divide-y divide-black/10 border-y border-black/10 text-sm">
            {termines.map((r) => (
              <li key={r.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-aura-navy">
                  {LIBELLES_POSTE[r.poste]} — {r.membre.prenom} {r.membre.nom}
                </span>
                <span className="text-xs text-black/50">
                  {formaterDate(r.mandatDebut)} → {r.mandatFin ? formaterDate(r.mandatFin) : "—"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-8 text-sm text-black/60">
        Page publique :{" "}
        <Link href="/conseil" className="text-aura-navy underline">
          Notre conseil
        </Link>
      </p>
    </div>
  );
}
