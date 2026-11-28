import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma, StatutInscriptionPublique } from "@/generated/prisma/client";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, CLASSE_CHAMP, CLASSE_LIBELLE, LienRetour, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { LIBELLES_STATUT_BILLET } from "@/lib/billets";
import { formaterDate, formaterDateHeure } from "@/lib/dates";
import { formaterMontant, formaterPrix, LIBELLES_MODE_INSCRIPTION, LIBELLES_TARIF } from "@/lib/evenements";
import { aPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { marquerBilletUtiliseAction } from "../../evenements/actions";
import { ajouterInscriptionAction, annulerInscriptionAction, marquerInscriptionPayeeAction, renvoyerBilletAction } from "../actions";

const FILTRES = {
  tous: "Toutes",
  EN_ATTENTE: "En attente de paiement",
  PAYEE: "Payées",
  entrees: "Entrées validées",
  ANNULEE: "Annulées",
} as const;
type Filtre = keyof typeof FILTRES;

const COULEUR_STATUT: Record<StatutInscriptionPublique, "or" | "vert" | "rouge"> = {
  EN_ATTENTE: "or",
  PAYEE: "vert",
  ANNULEE: "rouge",
};

export default async function InscriptionsEvenementPage({
  params,
  searchParams,
}: PageProps<"/membres/administration/inscriptions/[id]">) {
  const session = await sessionAvec("evenements.inscriptions");
  if (!session) return <AccesRefuse />;
  const peutGererEvenement = aPermission(session.user.role, "evenements.gerer");
  const { id } = await params;
  const sp = await searchParams;
  const filtre: Filtre = typeof sp.filtre === "string" && sp.filtre in FILTRES ? (sp.filtre as Filtre) : "tous";
  const recherche = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";

  const evenement = await prisma.evenement.findUnique({
    where: { id },
    include: {
      formules: { orderBy: { ordre: "asc" } },
      inscriptions: {
        orderBy: { createdAt: "asc" },
        include: { membre: { select: { prenom: true, nom: true, telephone: true, user: { select: { email: true } } } } },
      },
    },
  });
  if (!evenement) notFound();

  const toutes = await prisma.inscriptionPubliqueEvenement.findMany({
    where: { evenementId: evenement.id },
    select: { statut: true, montantTotal: true, utiliseeLe: true, lignes: { select: { personnes: true } } },
  });
  const actives = toutes.filter((i) => i.statut !== "ANNULEE");
  const personnes = actives.reduce((n, i) => n + i.lignes.reduce((s, l) => s + l.personnes, 0), 0) + evenement.inscriptions.length;
  const somme = (statut: StatutInscriptionPublique) =>
    actives.filter((i) => i.statut === statut).reduce((n, i) => n + Number(i.montantTotal), 0);
  const nbEnAttente = actives.filter((i) => i.statut === "EN_ATTENTE").length;
  const nbEntrees = toutes.filter((i) => i.utiliseeLe).length;

  const where: Prisma.InscriptionPubliqueEvenementWhereInput = { evenementId: evenement.id };
  if (filtre === "entrees") where.utiliseeLe = { not: null };
  else if (filtre !== "tous") where.statut = filtre;
  if (recherche) {
    where.OR = [
      { prenom: { contains: recherche, mode: "insensitive" } },
      { nom: { contains: recherche, mode: "insensitive" } },
      { courriel: { contains: recherche, mode: "insensitive" } },
      { code: { contains: recherche.toUpperCase() } },
    ];
  }
  const inscriptions = await prisma.inscriptionPubliqueEvenement.findMany({
    where,
    orderBy: { createdAt: "asc" },
    include: { lignes: { include: { formule: { select: { libelle: true } } } } },
  });

  const formulesActives = evenement.formules.filter((f) => f.actif);
  const membres = formulesActives.length
    ? await prisma.membre.findMany({
        where: { statut: "ACTIF" },
        orderBy: [{ nom: "asc" }, { prenom: "asc" }],
        select: { id: true, prenom: true, nom: true },
      })
    : [];

  const lienFiltre = (f: Filtre) => {
    const q = new URLSearchParams();
    if (f !== "tous") q.set("filtre", f);
    if (recherche) q.set("q", recherche);
    const s = q.toString();
    return `/membres/administration/inscriptions/${evenement.id}${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <LienRetour href="/membres/administration/inscriptions" libelle="Toutes les inscriptions" />
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-aura-navy">{evenement.titre}</h1>
          <p className="mt-1 text-sm text-black/60">
            {formaterDateHeure(evenement.dateDebut)}
            {evenement.lieu ? ` · ${evenement.lieu}` : ""} · {LIBELLES_MODE_INSCRIPTION[evenement.modeInscription]}
            {evenement.dateLimiteInscription ? ` · inscriptions jusqu’au ${formaterDateHeure(evenement.dateLimiteInscription)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {peutGererEvenement && (
            <Link href={`/membres/administration/evenements/${evenement.id}`} className="font-medium text-aura-navy underline underline-offset-2">
              Modifier l&rsquo;événement
            </Link>
          )}
          <a href={`/api/administration/evenements/${evenement.id}/inscriptions`} className="font-medium text-aura-navy underline underline-offset-2">
            Exporter (CSV)
          </a>
          {evenement.visibilite !== "ADMIN" && (
            <Link href={`/evenements/${evenement.id}`} target="_blank" className="font-medium text-aura-navy underline underline-offset-2">
              Page de l&rsquo;événement
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          ["Personnes", `${personnes}${evenement.capacite ? ` / ${evenement.capacite}` : ""}`],
          ["Encaissé", formaterMontant(somme("PAYEE"))],
          ["En attente", `${formaterMontant(somme("EN_ATTENTE"))} (${nbEnAttente})`],
          ["Entrées validées", String(nbEntrees)],
        ].map(([libelle, valeur]) => (
          <div key={libelle} className="rounded-lg border border-black/10 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-black/50">{libelle}</p>
            <p className="mt-1 text-xl font-bold text-aura-navy">{valeur}</p>
          </div>
        ))}
      </div>

      {formulesActives.length > 0 && (
        <details className="mt-6 rounded-lg border border-black/10 p-5">
          <summary className="cursor-pointer font-semibold text-aura-navy">Ajouter une inscription (téléphone, sur place…)</summary>
          <FormulaireAction action={ajouterInscriptionAction} libelleBouton="Ajouter l'inscription" className="mt-4 space-y-4">
            <input type="hidden" name="evenementId" value={evenement.id} />
            <div>
              <label htmlFor="membreId" className={CLASSE_LIBELLE}>
                Membre
              </label>
              <select id="membreId" name="membreId" defaultValue="" className={CLASSE_CHAMP}>
                <option value="">— Personne du grand public (remplir ci-dessous) —</option>
                {membres.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom} {m.prenom}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-black/50">
                Pour un membre, le tarif (membre ou conseil) et les coordonnées sont repris automatiquement.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["prenom", "Prénom", "text"],
                  ["nom", "Nom", "text"],
                  ["courriel", "Courriel", "email"],
                  ["telephone", "Téléphone (facultatif)", "tel"],
                ] as const
              ).map(([nom, libelle, type]) => (
                <div key={nom}>
                  <label htmlFor={`ajout-${nom}`} className={CLASSE_LIBELLE}>
                    {libelle}
                  </label>
                  <input id={`ajout-${nom}`} name={nom} type={type} maxLength={nom === "courriel" ? 254 : 100} className={CLASSE_CHAMP} />
                </div>
              ))}
            </div>
            <div>
              <p className={CLASSE_LIBELLE}>Formules</p>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {formulesActives.map((f) => (
                  <label key={f.id} className="flex items-center justify-between gap-3 rounded-md border border-black/10 px-3 py-2 text-sm">
                    <span>
                      {f.libelle}
                      <span className="block text-xs text-black/55">
                        Public {formaterPrix(f.prix)}
                        {f.prixMembre !== null ? ` · membre ${formaterPrix(f.prixMembre)}` : ""} · {f.placesParFormule} pers.
                      </span>
                    </span>
                    <input
                      type="number"
                      name={`quantite_${f.id}`}
                      min={0}
                      max={20}
                      defaultValue={0}
                      aria-label={`Quantité ${f.libelle}`}
                      className="w-16 rounded-md border border-black/20 px-2 py-1 text-sm"
                    />
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="ajout-message" className={CLASSE_LIBELLE}>
                Note <span className="font-normal text-black/50">(facultatif)</span>
              </label>
              <input id="ajout-message" name="message" maxLength={1000} className={CLASSE_CHAMP} />
            </div>
            <div className="space-y-1 text-sm text-black/70">
              <label className="flex items-center gap-2">
                <input type="checkbox" name="dejaPaye" value="oui" className="h-4 w-4 accent-aura-navy" />
                Paiement déjà reçu : envoyer le billet tout de suite
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="ignorerCapacite" value="oui" className="h-4 w-4 accent-aura-navy" />
                Accepter même si l&rsquo;événement est complet
              </label>
            </div>
          </FormulaireAction>
        </details>
      )}

      {evenement.inscriptions.length > 0 && (
        <section className="mt-6 rounded-lg border border-black/10 p-5">
          <h2 className="font-semibold text-aura-navy">Membres inscrits avec « Je participe » ({evenement.inscriptions.length})</h2>
          <p className="mt-1 text-xs text-black/50">Inscription gratuite, sans billet (événement sans formule au moment de l&rsquo;inscription).</p>
          <ul className="mt-3 divide-y divide-black/5 text-sm">
            {evenement.inscriptions.map((i) => (
              <li key={i.id} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between">
                <span className="font-medium text-aura-navy">
                  {i.membre.prenom} {i.membre.nom}
                </span>
                <span className="text-black/60">
                  <a href={`mailto:${i.membre.user.email}`} className="underline">
                    {i.membre.user.email}
                  </a>
                  {i.membre.telephone ? ` · ${i.membre.telephone}` : ""} · le {formaterDate(i.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Filtrer les inscriptions" className="flex flex-wrap gap-1">
            {(Object.keys(FILTRES) as Filtre[]).map((f) => (
              <Link
                key={f}
                href={lienFiltre(f)}
                aria-current={f === filtre ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm ${f === filtre ? "bg-aura-navy text-white" : "border border-black/15 text-aura-navy hover:bg-black/5"}`}
              >
                {FILTRES[f]}
              </Link>
            ))}
          </nav>
          <form className="flex gap-2">
            {filtre !== "tous" && <input type="hidden" name="filtre" value={filtre} />}
            <input
              name="q"
              defaultValue={recherche}
              placeholder="Nom, courriel ou code"
              aria-label="Rechercher une inscription"
              className="w-56 rounded-md border border-black/20 px-3 py-1.5 text-sm"
            />
            <button type="submit" className="rounded-md border border-aura-navy px-3 py-1.5 text-sm font-medium text-aura-navy">
              Rechercher
            </button>
          </form>
        </div>

        {inscriptions.length === 0 ? (
          <p className="mt-6 rounded-md bg-black/5 px-4 py-6 text-center text-sm text-black/60">Aucune inscription pour ce filtre.</p>
        ) : (
          <ul className="mt-4 divide-y divide-black/10 border-y border-black/10 text-sm">
            {inscriptions.map((i) => {
              const montant = Number(i.montantTotal);
              return (
                <li key={i.id} className="py-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-aura-navy">
                        {i.prenom} {i.nom}
                        <Pastille couleur={COULEUR_STATUT[i.statut]}>{LIBELLES_STATUT_BILLET[i.statut]}</Pastille>
                        <Pastille couleur={i.tarif === "PUBLIC" ? "gris" : "navy"}>{LIBELLES_TARIF[i.tarif]}</Pastille>
                        {i.saisieManuelle && <Pastille couleur="gris">Saisie par l&rsquo;équipe</Pastille>}
                      </p>
                      <p className="mt-0.5 text-black/60">
                        <a href={`mailto:${i.courriel}?subject=${encodeURIComponent(`Votre inscription : ${evenement.titre}`)}`} className="underline">
                          {i.courriel}
                        </a>
                        {i.telephone && (
                          <>
                            {" · "}
                            <a href={`tel:${i.telephone.replace(/[^\d+]/g, "")}`} className="underline">
                              {i.telephone}
                            </a>
                          </>
                        )}{" "}
                        · inscrit le {formaterDate(i.createdAt)}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-black/55">Code : {i.code}</p>
                    </div>
                    <p className="shrink-0 font-semibold text-aura-navy">{formaterMontant(montant)}</p>
                  </div>

                  <ul className="mt-2 space-y-0.5 text-black/70">
                    {i.lignes.map((l) => (
                      <li key={l.id}>
                        {l.quantite} × {l.formule.libelle} ({l.personnes} pers.) — {formaterPrix(Number(l.prixUnitaire) * l.quantite)}
                      </li>
                    ))}
                  </ul>
                  {i.message && <p className="mt-1 italic text-black/60">« {i.message} »</p>}
                  {i.statut === "PAYEE" && i.payeeLe && (
                    <p className="mt-1 text-xs text-black/55">
                      Payée le {formaterDate(i.payeeLe)}
                      {i.notePaiement ? ` · ${i.notePaiement}` : ""}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-start gap-x-5 gap-y-2">
                    <Link
                      href={`/evenements/${evenement.id}/billet/${i.code}`}
                      target="_blank"
                      className="text-xs font-semibold text-aura-navy underline underline-offset-2 hover:text-aura-red"
                    >
                      Ouvrir le billet
                    </Link>

                    {i.statut === "EN_ATTENTE" && (
                      <FormulaireAction
                        action={marquerInscriptionPayeeAction}
                        libelleBouton="Paiement reçu"
                        libelleEnCours="Validation…"
                        confirmation={`Confirmer le paiement de ${i.prenom} ${i.nom} (${formaterMontant(montant)}) ? Le billet sera envoyé.`}
                        className="flex flex-wrap items-start gap-2"
                        classeBouton="[&_button]:!px-3 [&_button]:!py-1.5 [&_button]:!text-xs"
                      >
                        <input type="hidden" name="inscriptionId" value={i.id} />
                        <input
                          name="note"
                          maxLength={300}
                          placeholder="Référence Interac (facultatif)"
                          aria-label="Référence du paiement"
                          className="w-52 rounded-md border border-black/20 px-2 py-1 text-xs"
                        />
                      </FormulaireAction>
                    )}

                    {i.statut === "PAYEE" && (
                      <FormulaireAction action={renvoyerBilletAction} libelleBouton="Renvoyer le billet" libelleEnCours="Envoi…" variante="lien">
                        <input type="hidden" name="inscriptionId" value={i.id} />
                      </FormulaireAction>
                    )}

                    {i.statut === "PAYEE" &&
                      peutGererEvenement &&
                      (i.utiliseeLe ? (
                        <span className="text-xs font-medium text-aura-green">Entrée validée le {formaterDateHeure(i.utiliseeLe)}</span>
                      ) : (
                        <FormulaireAction
                          action={marquerBilletUtiliseAction}
                          libelleBouton="Valider l’entrée"
                          libelleEnCours="Validation…"
                          variante="lien"
                          confirmation={`Valider l'entrée de ${i.prenom} ${i.nom} ?`}
                        >
                          <input type="hidden" name="inscriptionId" value={i.id} />
                        </FormulaireAction>
                      ))}

                    {i.statut !== "ANNULEE" && (
                      <FormulaireAction
                        action={annulerInscriptionAction}
                        libelleBouton="Annuler l’inscription"
                        libelleEnCours="Annulation…"
                        variante="lien-danger"
                        confirmation={`Annuler l'inscription de ${i.prenom} ${i.nom} ? La personne sera prévenue par courriel.`}
                      >
                        <input type="hidden" name="inscriptionId" value={i.id} />
                      </FormulaireAction>
                    )}
                    {i.statut === "ANNULEE" && i.annuleeLe && (
                      <span className="text-xs text-black/50">Annulée le {formaterDate(i.annuleeLe)}</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
