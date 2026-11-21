import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CalendarClock } from "lucide-react";
import { CarteEvenement } from "@/components/contenu/carte-evenement";
import { analyserDate, versChampDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import type { Evenement } from "@/generated/prisma/client";

export const metadata: Metadata = {
  title: "Événements",
  description: "Les activités, rencontres et événements organisés par L'AURA.",
};

type Vue = "a-venir" | "en-cours" | "passes";

const VUES: { id: Vue; libelle: string }[] = [
  { id: "a-venir", libelle: "À venir" },
  { id: "en-cours", libelle: "En cours" },
  { id: "passes", libelle: "Passé" },
];

const TITRES: Record<Vue, { titre: string; description: string }> = {
  "a-venir": {
    titre: "À venir",
    description: "Les prochains rendez-vous de L’AURA : rencontres, célébrations et temps forts à ne pas manquer.",
  },
  "en-cours": {
    titre: "En cours",
    description: "Ces événements se déroulent en ce moment. Rejoignez-nous sur place.",
  },
  passes: {
    titre: "Passé",
    description: "Retrouvez les moments forts déjà vécus avec la communauté de L’AURA.",
  },
};

function vueDepuis(valeur: string | string[] | undefined): Vue {
  const v = Array.isArray(valeur) ? valeur[0] : valeur;
  return v === "en-cours" || v === "passes" ? v : "a-venir";
}

export default async function EvenementsPage({ searchParams }: PageProps<"/evenements">) {
  await connection();
  const { vue: vueDemandee } = await searchParams;
  const vue = vueDepuis(vueDemandee);

  const maintenant = new Date();
  // Début de la journée au Québec : un événement sans heure de fin reste « en cours » toute sa journée.
  const debutJournee = analyserDate(versChampDate(maintenant)) ?? maintenant;

  const evenements = await prisma.evenement.findMany({
    where: { visibilite: "PUBLIC" },
    orderBy: { dateDebut: "asc" },
    take: 200,
  });

  const parVue: Record<Vue, Evenement[]> = { "a-venir": [], "en-cours": [], passes: [] };
  for (const e of evenements) {
    if (e.dateDebut > maintenant) parVue["a-venir"].push(e);
    else if (e.dateFin ? e.dateFin >= maintenant : e.dateDebut >= debutJournee) parVue["en-cours"].push(e);
    else parVue.passes.push(e);
  }
  parVue.passes.sort((a, b) => b.dateDebut.getTime() - a.dateDebut.getTime());

  const listes = parVue[vue];
  const prochain = parVue["a-venir"][0] ?? parVue["en-cours"][0] ?? null;
  // L'en-tête privilégie l'affiche officielle ; à défaut, la photo d'ambiance.
  const afficheProchain = prochain ? prochain.image ?? prochain.imageCarte : null;

  return (
    <div className="bg-white">
      <nav aria-label="Filtrer les événements" className="sticky top-16 z-40 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-lg px-6 py-3">
          <ul className="grid grid-cols-3 gap-1 rounded-full bg-neutral-100 p-1">
            {VUES.map((v) => {
              const actif = v.id === vue;
              const nombre = parVue[v.id].length;
              return (
                <li key={v.id}>
                  <Link
                    href={`/evenements?vue=${v.id}`}
                    aria-current={actif ? "page" : undefined}
                    className={`flex items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition ${
                      actif ? "bg-aura-ink text-white" : "text-aura-ink/55 hover:text-aura-ink"
                    }`}
                  >
                    {v.libelle}
                    <span className={`text-xs font-medium ${actif ? "text-white/60" : "text-aura-ink/35"}`}>
                      {nombre}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 pb-10 pt-10 sm:pb-14 sm:pt-12">
          <div className="grid items-center gap-10 lg:grid-cols-[1.06fr_0.94fr]">
            <div>
              <p className="text-sm font-medium text-aura-maple">Le carnet des rendez-vous</p>
              <h1 className="font-display mt-4 max-w-xl text-3xl font-bold leading-[1.05] text-aura-ink sm:text-4xl lg:text-5xl">
                Des rendez-vous qui rassemblent
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-aura-ink/70">
                Sommets, forums, galas et célébrations : les moments qui font vivre le{" "}
                <Link
                  href="/plan-action"
                  className="font-semibold text-aura-maple underline decoration-aura-honey decoration-2 underline-offset-4"
                >
                  plan d’action
                </Link>{" "}
                de L’AURA, entre le Canada et l’Afrique.
              </p>

              <p className="mt-6 text-sm text-aura-ink/60">
                {parVue["a-venir"].length} à venir
                <span aria-hidden className="mx-2 text-aura-ink/25">
                  ·
                </span>
                {parVue["en-cours"].length} en cours
                <span aria-hidden className="mx-2 text-aura-ink/25">
                  ·
                </span>
                {parVue.passes.length} passé{parVue.passes.length > 1 ? "s" : ""}
              </p>

              <p className="mt-3 text-sm italic text-aura-ink/45">
                Réservation en ligne, paiement par virement Interac, billet avec code QR.
              </p>
            </div>

            {prochain ? (
              <div className="mx-auto w-full max-w-[260px] sm:max-w-[300px]">
                <Link href={`/evenements/${prochain.id}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100">
                    {afficheProchain ? (
                      <Image
                        src={afficheProchain}
                        alt={`Affiche de ${prochain.titre}`}
                        fill
                        priority
                        sizes="(min-width: 1024px) 300px, 90vw"
                        className="object-cover transition duration-700 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div aria-hidden className="absolute inset-0 bg-aura-ink">
                        <span className="font-display absolute -bottom-6 right-4 text-[7rem] font-bold leading-none text-white/10">
                          {prochain.dateDebut.getFullYear()}
                        </span>
                      </div>
                    )}
                  </div>
                </Link>
                <div className="mt-4 text-center">
                  <Link
                    href={`/evenements/${prochain.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-aura-maple underline-offset-4 hover:underline"
                  >
                    Voir le programme
                    <ArrowRight size={15} aria-hidden />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-sm rounded-2xl bg-neutral-50 p-8 text-center">
                <CalendarClock size={30} className="mx-auto text-aura-maple" aria-hidden />
                <p className="font-display mt-4 text-2xl font-bold text-aura-ink">De nouveaux rendez-vous bientôt</p>
                <p className="mt-2 text-sm text-aura-ink/60">
                  L’agenda se remplit au fil de l’année. Revenez nous voir ou suivez nos actualités.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="liste" className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-16 pt-10 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-aura-ink sm:text-3xl">{TITRES[vue].titre}</h2>
            <p className="mt-2 max-w-2xl text-aura-ink/60">{TITRES[vue].description}</p>
          </div>
          {vue === "en-cours" && listes.length > 0 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-aura-forest/10 px-4 py-2 text-sm font-semibold text-aura-forest-dark">
              <span className="h-2 w-2 animate-pulse rounded-full bg-aura-forest" aria-hidden />
              En direct
            </span>
          )}
        </div>

        <div className="mt-8">
          {listes.length === 0 ? (
            <div className="rounded-2xl bg-neutral-50 px-6 py-16 text-center">
              <p className="font-display text-2xl font-bold text-aura-ink">
                {vue === "a-venir"
                  ? "Aucun événement à venir pour le moment"
                  : vue === "en-cours"
                    ? "Aucun événement en cours"
                    : "Aucun événement passé à afficher"}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-aura-ink/60">
                {vue === "a-venir"
                  ? "L’agenda se remplit au fil de l’année. Revenez bientôt ou consultez les événements passés."
                  : vue === "en-cours"
                    ? "Tous nos événements à venir sont dans l’onglet « À venir »."
                    : "Les prochains moments forts sont dans l’onglet « À venir »."}
              </p>
              <Link
                href={`/evenements?vue=${vue === "a-venir" ? "passes" : "a-venir"}`}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-aura-maple underline-offset-4 hover:underline"
              >
                {vue === "a-venir" ? "Voir les événements passés" : "Voir les événements à venir"}
                <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          ) : (
            <div className="grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {listes.map((e) => (
                <CarteEvenement
                  key={e.id}
                  evenement={e}
                  variante="affiche"
                  passe={vue === "passes"}
                  enCours={vue === "en-cours"}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
