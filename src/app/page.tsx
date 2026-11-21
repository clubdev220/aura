import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Briefcase,
  Globe2,
  GraduationCap,
  Handshake,
  Leaf,
  Palette,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { WeavePattern } from "@/components/weave-pattern";
import { Reveal, RevealItem, TimelineLine } from "@/components/reveal";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

type Axe = {
  titre: string;
  texte: string;
  Icon: LucideIcon;
};

const axes: Axe[] = [
  {
    titre: "Rapprochement et dialogue international",
    texte: "Favoriser les échanges culturels, scientifiques et communautaires.",
    Icon: Handshake,
  },
  {
    titre: "Forums économiques & transfert de connaissances",
    texte: "Foires commerciales, ateliers et délégations bilatérales pour l'accès aux marchés.",
    Icon: Briefcase,
  },
  {
    titre: "Soutien à l'intégration académique",
    texte: "Accompagnement des étudiants internationaux et des professeurs immigrants.",
    Icon: GraduationCap,
  },
  {
    titre: "Leadership culturel",
    texte: "Valorisation d'initiatives exemplaires comme Miss Saguenay-Lac-Saint-Jean.",
    Icon: Palette,
  },
  {
    titre: "Intégration par le sport",
    texte: "Santé et vivre-ensemble, notamment via la Coupe d'Afrique des Nations montréalaise.",
    Icon: Trophy,
  },
  {
    titre: "Développement durable",
    texte: "Initiatives éco-citoyennes au sein des projets communautaires.",
    Icon: Leaf,
  },
  {
    titre: "Représentations à l'international",
    texte: "Bureaux, antennes et comités de liaison dans différents pays d'Afrique.",
    Icon: Globe2,
  },
];

const chiffres = [
  { valeur: "07", label: "Objectifs fondamentaux" },
  { valeur: "10", label: "Objets légaux de la mission" },
  { valeur: "05", label: "Années de plan stratégique" },
  { valeur: "02", label: "Continents réunis" },
];

export default function HomePage() {
  return (
    <div>
      {/* HERO */}
      <section className="zone-sombre relative overflow-hidden text-white">
        <Image
          src="/images/montreal-nuit-mont-royal.webp"
          alt="Vue nocturne de la ville de Montréal depuis le Mont-Royal"
          fill
          preload
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-aura-navy via-aura-navy/90 to-aura-navy/50" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-6 py-20 sm:py-28 lg:grid-cols-[1.3fr_0.7fr] lg:py-36">
          <div className="min-w-0">
            <p className="border-l-2 border-aura-gold pl-4 text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">
              Transition Partenariale — Canada · Québec · Afrique
            </p>
            <h1 className="font-display mt-8 text-[2rem] font-bold leading-[1.05] min-[360px]:text-4xl min-[440px]:text-5xl sm:text-6xl lg:text-[3.5rem] xl:text-7xl">
              L&rsquo;excellence
              <br />
              au service du
              <br />
              codéveloppement
            </h1>
            <p className="mt-8 max-w-lg text-base text-white/75 sm:text-lg">
              L&rsquo;AURA jette un pont culturel, scientifique, social et professionnel entre le Canada
              et l&rsquo;Afrique, dans un esprit strictement apolitique et d&rsquo;utilité publique.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/mission"
                className="inline-flex items-center gap-2 border-2 border-aura-gold bg-aura-gold px-7 py-3 text-sm font-semibold uppercase tracking-wide text-aura-navy transition hover:bg-transparent hover:text-aura-gold"
              >
                Découvrir la mission <ArrowRight size={16} />
              </Link>
              <Link
                href="/a-propos"
                className="inline-flex items-center gap-2 border-2 border-white/40 px-7 py-3 text-sm font-semibold uppercase tracking-wide text-white transition hover:border-white hover:bg-white/10"
              >
                Qui sommes-nous
              </Link>
            </div>
          </div>

          <div className="hidden justify-self-end lg:flex lg:flex-col lg:items-center">
            <div className="flex h-52 w-52 items-center justify-center border border-white/20 p-6">
              <Image src="/logo-aura.png" alt="Emblème de L'AURA" width={160} height={160} className="h-40 w-40" />
            </div>
            <p className="mt-4 text-center text-xs uppercase tracking-[0.3em] text-white/60">
              Fondée 2026
            </p>
          </div>
        </div>
      </section>

      {/* CHIFFRES CLÉS */}
      <section className="relative overflow-hidden border-b border-black/10 bg-black/[.02]">
        <WeavePattern className="text-aura-navy" opacity={0.04} />
        <div className="relative mx-auto grid max-w-6xl grid-cols-2 divide-x divide-black/10 px-6 sm:grid-cols-4">
          {chiffres.map((c) => (
            <div key={c.label} className="px-4 py-10 text-center">
              <p className="font-display text-4xl font-bold text-aura-navy">{c.valeur}</p>
              <p className="mt-2 text-xs uppercase tracking-wide text-black/60">{c.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PONT VISUEL CANADA-AFRIQUE */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal delay={0}>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-aura-maple-dark">
              Le pont Canada – Afrique
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold leading-tight text-aura-ink sm:text-4xl">
              Un pont entre
              <br />
              deux continents
            </h2>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2">
          <Reveal delay={100}>
            <figure className="group">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-aura-ink/5">
                <Image
                  src="/images/accueil-photo-3.jpg"
                  alt="Rencontres et partenariat au sein de L'AURA"
                  fill
                  sizes="(min-width: 1152px) 560px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <figcaption className="mt-4 flex items-baseline gap-3">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-aura-maple-dark">
                  Rencontres &amp; partenariat
                </span>
                <span aria-hidden className="h-px flex-1 bg-aura-ink/10" />
              </figcaption>
            </figure>
          </Reveal>
          <Reveal delay={250}>
            <figure className="group">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-aura-ink/5">
                <Image
                  src="/images/accueil-photo-2.jpg"
                  alt="Culture et héritage — photo de L'AURA"
                  fill
                  sizes="(min-width: 1152px) 560px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <figcaption className="mt-4 flex items-baseline gap-3">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-aura-maple-dark">
                  Culture &amp; héritage
                </span>
                <span aria-hidden className="h-px flex-1 bg-aura-ink/10" />
              </figcaption>
            </figure>
          </Reveal>
        </div>

        <p className="mt-8 flex items-center justify-center gap-4 text-center text-[11px] font-semibold uppercase tracking-[0.25em] text-aura-ink/55">
          <span aria-hidden className="h-px w-10 bg-aura-honey sm:w-16" />
          Un pont entre deux continents — partenariat & héritage culturel
          <span aria-hidden className="h-px w-10 bg-aura-honey sm:w-16" />
        </p>
      </section>

      {/* 7 OBJECTIFS — feuille de route éditoriale */}
      <section className="relative overflow-hidden border-y border-black/10 bg-white py-20 sm:py-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: "radial-gradient(rgba(47,42,35,0.13) 0.5px, transparent 0.6px)",
            backgroundSize: "7px 7px",
          }}
        />

        <div className="relative mx-auto max-w-6xl px-6">
          <div className="grid gap-16 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            {/* Colonne éditoriale */}
            <div className="min-w-0">
              <Reveal delay={0}>
                <p className="text-base font-bold uppercase tracking-[0.2em] text-aura-maple sm:text-lg">
                  Notre feuille de route
                </p>
                <svg aria-hidden viewBox="0 0 190 12" fill="none" className="squiggle mt-2 h-3 w-48">
                  <path
                    pathLength={100}
                    d="M4 8c60-6 96 4 182-3"
                    stroke="#b81020"
                    strokeOpacity="0.45"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              </Reveal>
              <Reveal delay={120}>
                <h2 className="font-display mt-5 text-3xl font-bold leading-tight text-aura-ink sm:text-[2.6rem]">
                  Les 7 objectifs
                  <br />
                  fondamentaux
                </h2>
              </Reveal>
              <Reveal delay={220}>
                <p className="mt-5 max-w-md leading-relaxed text-aura-ink/65">
                  Sept axes structurants pour bâtir des ponts durables entre le Canada et l&rsquo;Afrique
                  — un cap clair, porté par des femmes et des hommes de terrain.
                </p>
              </Reveal>
              <Reveal delay={320}>
              <div className="relative mx-auto mt-12 w-full max-w-sm pr-10 sm:pr-12">
                <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] border border-aura-ink/10 shadow-[0_24px_60px_-30px_rgba(47,42,35,0.45)]">
                  <Image
                    src="/images/cooperation.jpg"
                    alt="Partenaires canadiens et africains réunis autour d'un même projet"
                    fill
                    sizes="(min-width: 1024px) 420px, (min-width: 640px) 60vw, 85vw"
                    className="object-cover transition-transform duration-700 hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-aura-ink/25 to-transparent" />
                </div>
                <figure className="polaroid-float absolute -bottom-8 right-0 w-32 bg-[#fbf6ec] p-2 pb-5 shadow-xl ring-1 ring-aura-ink/10 sm:w-40">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image
                      src="/images/chateau-frontenac-quebec.webp"
                      alt="Le Château Frontenac à Québec, point de départ du projet"
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="font-display mt-2 text-center text-[10px] italic leading-tight text-aura-ink/60">
                    Québec — point de départ
                  </figcaption>
                </figure>
              </div>
              </Reveal>
            </div>

            {/* Timeline des objectifs */}
            <div>
              <ol className="relative">
                <TimelineLine className="absolute bottom-3 left-6 top-3 w-px bg-gradient-to-b from-aura-maple/50 via-aura-forest/40 to-transparent" />
                {axes.map(({ titre, texte, Icon }, i) => (
                  <RevealItem key={titre} delay={i * 110} className="group relative flex gap-5 sm:gap-6">
                    <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-aura-honey bg-aura-maple text-aura-paper shadow-[0_6px_18px_-8px_rgba(47,42,35,0.75)] transition-all duration-300 group-hover:rotate-3 group-hover:scale-110">
                      <Icon size={20} strokeWidth={1.75} aria-hidden />
                    </div>
                    <div
                      className={`min-w-0 transition-transform duration-300 group-hover:translate-x-1.5 ${
                        i === axes.length - 1 ? "" : "mb-7 border-b border-aura-ink/10 pb-7"
                      }`}
                    >
                      <p className="font-display text-[11px] font-bold uppercase tracking-[0.24em] text-aura-maple-dark">
                        Objectif {String(i + 1).padStart(2, "0")}
                      </p>
                      <h3 className="font-display mt-1.5 text-lg font-bold leading-snug text-aura-ink transition-colors duration-300 group-hover:text-aura-maple-dark sm:text-xl">
                        {titre}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-aura-ink/65">{texte}</p>
                    </div>
                  </RevealItem>
                ))}
              </ol>
              <Reveal delay={200}>
                <p className="font-display mt-10 pl-[68px] text-sm italic text-aura-forest-dark sm:pl-[72px]">
                  Sept engagements, une même exigence : faire ensemble.
                </p>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* PLAN D'ACTION TEASER */}
      <section className="zone-sombre relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">
            Horizon 2026-2030
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
            Unir nos talents, bâtir nos avenirs
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-white/70">
            Découvrez les cinq années de déploiement de L&rsquo;AURA, du lancement officiel à Montréal
            jusqu&rsquo;à l&rsquo;expansion de nos antennes en Afrique.
          </p>
          <Link
            href="/plan-action"
            className="mt-9 inline-flex items-center gap-2 border-2 border-aura-gold bg-aura-gold px-7 py-3 text-sm font-semibold uppercase tracking-wide text-aura-navy transition hover:bg-transparent hover:text-aura-gold"
          >
            Voir le plan d&rsquo;action <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* CTA MEMBRES */}
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h2 className="font-display text-2xl font-bold text-aura-navy">Rejoignez L&rsquo;AURA</h2>
        <p className="mx-auto mt-3 max-w-xl text-black/60">
          Étudiant, entrepreneur ou institution : devenez membre et participez au codéveloppement entre le Canada et
          l&rsquo;Afrique. Déjà membre ? Accédez à l&rsquo;annuaire, à vos cotisations et aux documents internes.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-4">
        <Link
          href="/devenir-membre"
          className="inline-flex items-center gap-2 border-2 border-aura-gold bg-aura-gold px-7 py-3 text-sm font-semibold uppercase tracking-wide text-aura-navy transition hover:bg-transparent"
        >
          Devenir membre <ArrowRight size={16} />
        </Link>
        <Link
          href="/connexion"
          className="inline-flex items-center gap-2 border-2 border-aura-navy px-7 py-3 text-sm font-semibold uppercase tracking-wide text-aura-navy transition hover:bg-aura-navy hover:text-white"
        >
          Accéder à l&rsquo;espace membres <ArrowRight size={16} />
        </Link>
        </div>
      </section>
    </div>
  );
}
