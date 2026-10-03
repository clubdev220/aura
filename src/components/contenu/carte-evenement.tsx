import Link from "next/link";
import type { Evenement } from "@/generated/prisma/client";
import { CorpsTexte } from "@/components/contenu/corps-texte";
import { libelleAnneePlan } from "@/lib/contenu";
import { FUSEAU, formaterDate, formaterDateHeure, formaterHeure, versChampDate } from "@/lib/dates";

function plageHoraire(e: Evenement): string {
  if (!e.dateFin) return formaterDateHeure(e.dateDebut);
  if (versChampDate(e.dateDebut) === versChampDate(e.dateFin)) {
    return `${formaterDate(e.dateDebut)}, ${formaterHeure(e.dateDebut)} – ${formaterHeure(e.dateFin)}`;
  }
  return `Du ${formaterDateHeure(e.dateDebut)} au ${formaterDateHeure(e.dateFin)}`;
}

export function CarteEvenement({ evenement: e, passe = false, compacte = false }: { evenement: Evenement; passe?: boolean; compacte?: boolean }) {
  const jour = e.dateDebut.toLocaleDateString("fr-CA", { timeZone: FUSEAU, day: "numeric" });
  const mois = e.dateDebut.toLocaleDateString("fr-CA", { timeZone: FUSEAU, month: "short" }).replace(".", "");
  const annee = e.dateDebut.toLocaleDateString("fr-CA", { timeZone: FUSEAU, year: "numeric" });

  return (
    <article id={`evenement-${e.id}`} className={`flex gap-5 border-t border-black/10 py-8 first:border-0 first:pt-0 ${passe ? "opacity-75" : ""}`}>
      <div
        className={`flex h-20 w-16 shrink-0 flex-col items-center justify-center border-t-4 ${
          passe ? "border-black/30 bg-black/[.03]" : "border-aura-red bg-aura-navy text-white"
        }`}
      >
        <span className="font-display text-2xl font-bold leading-none">{jour}</span>
        <span className="mt-1 text-xs uppercase tracking-wide">{mois}</span>
        <span className={`text-[10px] ${passe ? "text-black/50" : "text-white/60"}`}>{annee}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-xl font-bold text-aura-navy">{e.titre}</h3>
        <p className="mt-1 text-sm text-black/60">
          {plageHoraire(e)}
          {e.lieu && <> · {e.lieu}</>}
        </p>
        {e.anneePlan && (
          <Link href="/plan-action" className="mt-2 inline-block text-xs font-semibold uppercase tracking-wide text-aura-gold hover:text-aura-red">
            {libelleAnneePlan(e.anneePlan)}
          </Link>
        )}
        {!compacte && <CorpsTexte texte={e.description} className="mt-3 text-sm text-black/70" />}
      </div>
    </article>
  );
}
