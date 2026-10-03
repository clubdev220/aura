import Link from "next/link";
import { AccesRefuse, Pastille } from "@/components/admin/ui";
import { CATEGORIES_COTISATION } from "@/lib/adhesion";
import { sessionAvec } from "@/lib/autorisation";
import {
  COULEURS_STATUT_COTISATION,
  delaiGraceJours,
  formaterMontant,
  LIBELLES_MODE_PAIEMENT,
  LIBELLES_STATUT_COTISATION,
  marquerRetards,
  MODES_PAIEMENT,
} from "@/lib/cotisations";
import { anneeCourante as anneeDuJour, formaterDate, versChampDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { BoutonGenerer, FormulaireCotisation } from "./formulaire-cotisation";

const FILTRES = {
  toutes: "Toutes",
  EN_RETARD: "En retard",
  EN_ATTENTE: "En attente",
  PAYEE: "Payées",
  aucune: "Non enregistrées",
} as const;
type Filtre = keyof typeof FILTRES;

function Indicateur({ libelle, valeur, detail, accent }: { libelle: string; valeur: string; detail: string; accent: string }) {
  return (
    <div className={`border-t-4 ${accent} bg-white p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-black/60">{libelle}</p>
      <p className="font-display mt-1 text-2xl font-bold text-aura-navy">{valeur}</p>
      <p className="mt-0.5 text-xs text-black/50">{detail}</p>
    </div>
  );
}

export default async function CotisationsPage({ searchParams }: PageProps<"/membres/administration/cotisations">) {
  if (!(await sessionAvec("cotisations.gerer"))) return <AccesRefuse />;
  await marquerRetards();

  const anneeCourante = anneeDuJour();
  const params = await searchParams;
  const anneeDemandee = Number(Array.isArray(params.annee) ? params.annee[0] : params.annee);
  const annee = Number.isInteger(anneeDemandee) && anneeDemandee >= 2000 && anneeDemandee <= anneeCourante + 1 ? anneeDemandee : anneeCourante;
  const filtre: Filtre = typeof params.filtre === "string" && params.filtre in FILTRES ? (params.filtre as Filtre) : "toutes";

  const [anneesEnregistrees, membres, grace] = await Promise.all([
    prisma.cotisation.findMany({ distinct: ["annee"], select: { annee: true } }),
    prisma.membre.findMany({
      where: { OR: [{ statut: "ACTIF" }, { cotisations: { some: { annee } } }] },
      include: {
        cotisations: { where: { annee }, include: { valideePar: { select: { membre: { select: { prenom: true, nom: true } } } } } },
      },
      orderBy: [{ nom: "asc" }, { prenom: "asc" }],
    }),
    delaiGraceJours(),
  ]);
  const premiereAnnee = Math.min(anneeCourante, ...anneesEnregistrees.map((c) => c.annee));
  const anneesDisponibles = Array.from({ length: anneeCourante + 2 - premiereAnnee }, (_, i) => anneeCourante + 1 - i);

  const cotisations = membres.flatMap((m) => m.cotisations);
  const somme = (liste: typeof cotisations) => liste.reduce((s, c) => s + Number(c.montant), 0);
  const parStatut = (s: string) => cotisations.filter((c) => c.statut === s);
  const manquantes = membres.filter((m) => m.statut === "ACTIF" && m.cotisations.length === 0).length;

  const visibles = membres.filter((m) => {
    const c = m.cotisations[0];
    if (filtre === "toutes") return true;
    if (filtre === "aucune") return !c;
    return c?.statut === filtre;
  });
  const lien = (f: Filtre) => `/membres/administration/cotisations?annee=${annee}${f === "toutes" ? "" : `&filtre=${f}`}`;
  const modes = MODES_PAIEMENT.map((m) => ({ valeur: m, libelle: LIBELLES_MODE_PAIEMENT[m] }));
  const aujourdhui = versChampDate(new Date());

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Adhésions & cotisations {annee}</h1>
      <p className="mt-1 text-sm text-black/60">
        Une cotisation en attente passe automatiquement « En retard » {grace} jours après son échéance (1<sup>er</sup> janvier, ou date
        d&rsquo;adhésion pour un nouveau membre).
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <form method="get" className="flex items-end gap-2">
          <label className="text-sm text-black/60">
            Année
            <select name="annee" defaultValue={annee} className="ml-2 rounded-md border border-black/20 px-2 py-1 text-aura-navy">
              {anneesDisponibles.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="rounded-md border border-aura-navy px-3 py-1 text-sm text-aura-navy">
            Afficher
          </button>
        </form>
        { }
        <a href={`/api/administration/export/cotisations?annee=${annee}`} className="text-sm text-aura-navy underline">
          Exporter {annee} (CSV)
        </a>
        {annee >= anneeCourante - 1 && <BoutonGenerer annee={annee} manquantes={manquantes} />}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Indicateur libelle="Attendu" valeur={formaterMontant(somme(cotisations))} detail={`${cotisations.length} cotisation(s)`} accent="border-aura-navy" />
        <Indicateur libelle="Encaissé" valeur={formaterMontant(somme(parStatut("PAYEE")))} detail={`${parStatut("PAYEE").length} payée(s)`} accent="border-aura-green" />
        <Indicateur libelle="En attente" valeur={formaterMontant(somme(parStatut("EN_ATTENTE")))} detail={`${parStatut("EN_ATTENTE").length} membre(s)`} accent="border-aura-gold" />
        <Indicateur libelle="En retard" valeur={formaterMontant(somme(parStatut("EN_RETARD")))} detail={`${parStatut("EN_RETARD").length} membre(s)`} accent="border-aura-red" />
      </div>

      <nav aria-label="Filtrer les cotisations" className="mt-6 flex flex-wrap gap-2 text-sm">
        {(Object.keys(FILTRES) as Filtre[]).map((f) => (
          <Link
            key={f}
            href={lien(f)}
            aria-current={f === filtre ? "page" : undefined}
            className={`rounded-md border px-3 py-1.5 ${f === filtre ? "border-aura-navy bg-aura-navy text-white" : "border-black/15 text-aura-navy hover:border-aura-navy"}`}
          >
            {FILTRES[f]}
          </Link>
        ))}
      </nav>

      <div className="mt-4 overflow-x-auto rounded-lg border border-black/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[.03] text-black/60">
            <tr>
              <th className="px-4 py-3">Membre</th>
              <th className="px-4 py-3">Montant</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Paiement</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((m) => {
              const c = m.cotisations[0];
              const validePar = c?.valideePar?.membre ? `${c.valideePar.membre.prenom} ${c.valideePar.membre.nom}` : null;
              return (
                <tr key={m.id} className="border-t border-black/5 align-top">
                  <td className="px-4 py-3">
                    <span className="font-medium text-aura-navy">
                      {m.prenom} {m.nom}
                    </span>
                    <span className="block text-xs text-black/50">
                      {m.categorieCotisation ? CATEGORIES_COTISATION[m.categorieCotisation].libelle : "Catégorie non précisée"}
                      {m.statut !== "ACTIF" && " · membre non actif"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{c ? formaterMontant(c.montant) : "—"}</td>
                  <td className="px-4 py-3">
                    {c ? <Pastille couleur={COULEURS_STATUT_COTISATION[c.statut]}>{LIBELLES_STATUT_COTISATION[c.statut]}</Pastille> : <Pastille couleur="gris">Non enregistrée</Pastille>}
                    {c?.echeance && c.statut !== "PAYEE" && <span className="mt-1 block text-xs text-black/50">Échéance : {formaterDate(c.echeance)}</span>}
                  </td>
                  <td className="px-4 py-3">
                    {c?.statut === "PAYEE" && (
                      <div className="mb-2 text-xs text-black/60">
                        {c.modePaiement && LIBELLES_MODE_PAIEMENT[c.modePaiement]}
                        {c.datePaiement && ` · ${formaterDate(c.datePaiement)}`}
                        {c.reference && ` · réf. ${c.reference}`}
                        {validePar && <span className="block">Validé par {validePar}</span>}
                        {c.numeroRecu && (
                           
                          <a href={`/api/cotisations/${c.id}/recu`} className="mt-1 inline-block font-semibold text-aura-navy underline">
                            Reçu {c.numeroRecu} (PDF)
                          </a>
                        )}
                      </div>
                    )}
                    <details>
                      <summary className="cursor-pointer text-aura-navy underline">{c ? "Modifier" : "Enregistrer"}</summary>
                      <div className="mt-3 w-[min(36rem,80vw)]">
                        <FormulaireCotisation
                          membreId={m.id}
                          annee={annee}
                          montant={c?.montant.toString() ?? ""}
                          statut={c?.statut ?? "EN_ATTENTE"}
                          modePaiement={c?.modePaiement ?? ""}
                          datePaiement={c?.datePaiement ? versChampDate(c.datePaiement) : ""}
                          reference={c?.reference ?? ""}
                          note={c?.note ?? ""}
                          modes={modes}
                          aujourdhui={aujourdhui}
                        />
                      </div>
                    </details>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {visibles.length === 0 && <p className="px-4 py-6 text-center text-black/60">Aucun membre dans cette catégorie.</p>}
      </div>
    </div>
  );
}
