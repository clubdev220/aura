import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import type { Evenement } from "@/generated/prisma/client";
import { libelleAnneePlan } from "@/lib/contenu";
import { FUSEAU, formaterDate, formaterDateHeure, formaterHeure, versChampDate } from "@/lib/dates";

function plageHoraire(e: Evenement): string {
  if (!e.dateFin) return formaterDateHeure(e.dateDebut);
  if (versChampDate(e.dateDebut) === versChampDate(e.dateFin)) {
    return `${formaterDate(e.dateDebut)}, ${formaterHeure(e.dateDebut)} – ${formaterHeure(e.dateFin)}`;
  }
  return `Du ${formaterDateHeure(e.dateDebut)} au ${formaterDateHeure(e.dateFin)}`;
}

function resume(texte: string, longueur = 190): string {
  const propre = texte.replace(/\s+/g, " ").trim();
  return propre.length > longueur ? `${propre.slice(0, longueur).replace(/\s+\S*$/, "")}…` : propre;
}

function Etiquette({ children, ton = "clair" }: { children: React.ReactNode; ton?: "clair" | "miel" | "vert" }) {
  const styles = {
    clair: "bg-white/90 text-aura-ink",
    miel: "bg-aura-honey text-aura-ink",
    vert: "bg-aura-forest text-white",
  }[ton];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${styles}`}>
      {children}
    </span>
  );
}

/**
 * Carte d'événement.
 * - `liste` : ligne compacte pour l'espace membres et les listes.
 * - `affiche` : carte verticale avec visuel, pour la page publique des événements.
 */
export function CarteEvenement({
  evenement: e,
  passe = false,
  enCours = false,
  compacte = false,
  variante = "liste",
  action,
}: {
  evenement: Evenement;
  passe?: boolean;
  enCours?: boolean;
  compacte?: boolean;
  variante?: "liste" | "affiche";
  /** Zone d'action propre à la page (ex. « Je participe » dans l'espace membres), affichée dans la carte. */
  action?: ReactNode;
}) {
  const lien = `/evenements/${e.id}`;
  const libelleLien = passe ? "Voir l’événement" : e.inscriptionPublique ? "S’inscrire" : "En savoir plus";
  const jour = e.dateDebut.toLocaleDateString("fr-CA", { timeZone: FUSEAU, day: "numeric" });
  const mois = e.dateDebut.toLocaleDateString("fr-CA", { timeZone: FUSEAU, month: "short" }).replace(".", "");
  const annee = e.dateDebut.toLocaleDateString("fr-CA", { timeZone: FUSEAU, year: "numeric" });
  // La carte privilégie la photo d'ambiance ; l'affiche officielle reste l'en-tête de la liste.
  const visuel = e.imageCarte ?? e.image;

  if (variante === "affiche") {
    return (
      <article
        id={`evenement-${e.id}`}
        className={`group flex h-full flex-col ${passe ? "opacity-80" : ""}`}
      >
        <Link
          href={lien}
          aria-label={`${e.titre} : voir l’événement`}
          className={`relative block aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-aura-maple focus-visible:ring-offset-2 ${passe ? "grayscale" : ""}`}
        >
          {visuel ? (
            <Image
              src={visuel}
              alt=""
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              className="object-cover transition duration-700 group-hover:scale-[1.02]"
            />
          ) : (
            <div aria-hidden className="absolute inset-0 bg-aura-ink">
              <span className="font-display absolute -bottom-6 right-4 text-[7rem] font-bold leading-none text-white/10">{annee}</span>
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {enCours && <Etiquette ton="vert"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />En cours</Etiquette>}
            {!passe && !enCours && e.inscriptionPublique && <Etiquette ton="miel">Inscriptions ouvertes</Etiquette>}
            {passe && <Etiquette>Terminé</Etiquette>}
          </div>
        </Link>

        <div className="flex flex-1 flex-col pt-4">
          <p className="inline-flex items-center gap-1.5 text-sm text-aura-ink/60">
            <CalendarDays size={15} aria-hidden />
            {plageHoraire(e)}
          </p>
          <h3 className="font-display mt-2 text-lg font-bold leading-snug text-aura-ink">
            <Link href={lien} className="underline-offset-4 transition hover:text-aura-maple hover:underline focus:outline-none focus-visible:underline">
              {e.titre}
            </Link>
          </h3>
          {e.lieu && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-aura-ink/55">
              <MapPin size={14} aria-hidden />
              {e.lieu}
            </p>
          )}
          {!compacte && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-aura-ink/65">{resume(e.description, 150)}</p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
            <Link
              href={lien}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-aura-maple focus-visible:ring-offset-2 ${
                passe ? "border border-aura-ink/20 text-aura-ink hover:border-aura-maple hover:text-aura-maple" : "bg-aura-maple text-white hover:bg-aura-maple-dark"
              }`}
            >
              {libelleLien}
              <ArrowRight size={15} aria-hidden />
            </Link>
            {e.anneePlan && (
              <Link href="/plan-action" className="text-xs font-semibold uppercase tracking-wide text-aura-gold-dark hover:text-aura-maple">
                {libelleAnneePlan(e.anneePlan)}
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      id={`evenement-${e.id}`}
      className={`group overflow-hidden rounded-2xl border bg-white transition ${
        passe
          ? "border-black/10 opacity-80"
          : "border-aura-ink/10 hover:-translate-y-0.5 hover:border-aura-maple/30 hover:shadow-[0_24px_50px_-32px_rgba(47,42,35,0.45)]"
      }`}
    >
      <div className="flex flex-col sm:flex-row">
        <div className={`flex items-center gap-3 p-5 sm:w-24 sm:flex-col sm:justify-center sm:gap-1 sm:p-4 ${passe ? "bg-black/[.03]" : "bg-aura-paper/70"}`}>
          <span className={`font-display text-3xl font-bold leading-none ${passe ? "text-aura-ink/45" : "text-aura-maple"}`}>{jour}</span>
          <div className="sm:text-center">
            <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-aura-ink/60">{mois}</span>
            <span className="block text-[11px] text-aura-ink/45">{annee}</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 p-5 sm:py-5 sm:pl-5 sm:pr-6">
          <div className="flex flex-wrap items-center gap-2">
            {enCours && <Etiquette ton="vert"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />En cours</Etiquette>}
            {!passe && !enCours && e.inscriptionPublique && <Etiquette ton="miel">Inscriptions ouvertes</Etiquette>}
            {e.anneePlan && (
              <Link href="/plan-action" className="text-xs font-semibold uppercase tracking-wide text-aura-gold-dark hover:text-aura-maple">
                {libelleAnneePlan(e.anneePlan)}
              </Link>
            )}
          </div>

          <h3 className="font-display mt-2 text-xl font-bold text-aura-ink">
            <Link href={lien} className="underline-offset-4 transition hover:text-aura-maple hover:underline focus:outline-none focus-visible:underline">
              {e.titre}
            </Link>
          </h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-aura-ink/60">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} aria-hidden />
              {plageHoraire(e)}
            </span>
            {e.lieu && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} aria-hidden />
                {e.lieu}
              </span>
            )}
          </p>

          {!compacte && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-aura-ink/70">{resume(e.description, 260)}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            {action}
            <Link
              href={lien}
              className={
                action
                  ? "inline-flex items-center gap-1.5 text-sm font-semibold text-aura-ink/70 underline-offset-4 hover:text-aura-maple hover:underline"
                  : "inline-flex items-center gap-2 rounded-full bg-aura-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-aura-maple focus:outline-none focus:ring-2 focus:ring-aura-gold focus:ring-offset-2"
              }
            >
              {action ? "Voir le détail" : libelleLien}
              <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
        </div>

        {visuel && !compacte && (
          <Link href={lien} tabIndex={-1} aria-hidden className="relative hidden w-48 shrink-0 self-stretch md:block">
            <Image src={visuel} alt="" fill sizes="192px" className="object-cover" />
          </Link>
        )}
      </div>
    </article>
  );
}
