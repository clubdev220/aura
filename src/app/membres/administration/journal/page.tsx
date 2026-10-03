import Link from "next/link";
import { AccesRefuse, EnTeteAdmin, EtatVide } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { formaterDateHeure } from "@/lib/dates";
import { FAMILLES_ACTION, LIBELLES_ACTION, type CodeAction } from "@/lib/journal";
import { LIBELLES_ROLE, estRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const PAR_PAGE = 50;

const LIBELLES_VALEUR: Record<string, string> = { ACTIF: "Actif", SUSPENDU: "Suspendu", INACTIF: "Ancien membre", PAYEE: "Payée", EN_ATTENTE: "En attente", EN_RETARD: "En retard" };

function libelleValeur(valeur: unknown): string {
  if (typeof valeur !== "string") return String(valeur);
  if (estRole(valeur)) return LIBELLES_ROLE[valeur];
  return LIBELLES_VALEUR[valeur] ?? valeur;
}

/** Résumé lisible des détails enregistrés avec l'action. */
function resumeDetails(details: unknown): string {
  if (!details || typeof details !== "object") return "";
  const d = details as Record<string, unknown>;
  if ("avant" in d && "apres" in d) return `${libelleValeur(d.avant)} → ${libelleValeur(d.apres)}`;
  return Object.entries(d)
    .map(([cle, valeur]) => `${cle} : ${libelleValeur(valeur)}`)
    .join(" · ");
}

export default async function JournalPage({ searchParams }: PageProps<"/membres/administration/journal">) {
  if (!(await sessionAvec("journal.voir"))) return <AccesRefuse />;

  const params = await searchParams;
  const famille = typeof params.famille === "string" && params.famille in FAMILLES_ACTION ? params.famille : undefined;
  const page = Math.max(1, Number(typeof params.page === "string" ? params.page : 1) || 1);
  const where = famille ? { action: { startsWith: `${famille}.` } } : {};

  const [entrees, total] = await Promise.all([
    prisma.journalAction.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAR_PAGE, take: PAR_PAGE }),
    prisma.journalAction.count({ where }),
  ]);
  const nbPages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lien = (p: { famille?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (p.famille) q.set("famille", p.famille);
    if (p.page && p.page > 1) q.set("page", String(p.page));
    const s = q.toString();
    return `/membres/administration/journal${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <EnTeteAdmin titre="Journal des actions" description="Historique des actions d'administration : qui a fait quoi, et quand." />

      <nav aria-label="Filtrer par type d'action" className="mt-6 flex flex-wrap gap-2 text-sm">
        {[{ cle: undefined, libelle: "Tout" }, ...Object.entries(FAMILLES_ACTION).map(([cle, libelle]) => ({ cle, libelle }))].map((f) => (
          <Link
            key={f.cle ?? "tout"}
            href={lien({ famille: f.cle })}
            aria-current={famille === f.cle ? "page" : undefined}
            className={`rounded-md border px-3 py-1.5 ${famille === f.cle ? "border-aura-navy bg-aura-navy text-white" : "border-black/15 text-aura-navy hover:border-aura-navy"}`}
          >
            {f.libelle}
          </Link>
        ))}
      </nav>

      {entrees.length === 0 ? (
        <EtatVide titre="Aucune action enregistrée pour le moment." />
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-black/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/[.03] text-black/60">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Par</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Concerne</th>
                <th className="px-4 py-3">Détails</th>
              </tr>
            </thead>
            <tbody>
              {entrees.map((e) => (
                <tr key={e.id} className="border-t border-black/5 align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-black/60">{formaterDateHeure(e.createdAt)}</td>
                  <td className="px-4 py-3 font-medium text-aura-navy">{e.auteurNom}</td>
                  <td className="px-4 py-3">{LIBELLES_ACTION[e.action as CodeAction] ?? e.action}</td>
                  <td className="px-4 py-3">{e.cibleLibelle ?? "—"}</td>
                  <td className="px-4 py-3 text-black/60">{resumeDetails(e.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {nbPages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={lien({ famille, page: page - 1 })} className="text-aura-navy underline">
              ← Plus récentes
            </Link>
          ) : (
            <span />
          )}
          <span className="text-black/60">
            Page {page} sur {nbPages}
          </span>
          {page < nbPages ? (
            <Link href={lien({ famille, page: page + 1 })} className="text-aura-navy underline">
              Plus anciennes →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
