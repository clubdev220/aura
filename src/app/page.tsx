import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { WeavePattern } from "@/components/weave-pattern";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const axes = [
  {
    titre: "Rapprochement et dialogue international",
    texte: "Favoriser les échanges culturels, scientifiques et communautaires.",
  },
  {
    titre: "Forums économiques & transfert de connaissances",
    texte: "Foires commerciales, ateliers et délégations bilatérales pour l'accès aux marchés.",
  },
  {
    titre: "Soutien à l'intégration académique",
    texte: "Accompagnement des étudiants internationaux et des professeurs immigrants.",
  },
  {
    titre: "Leadership culturel",
    texte: "Valorisation d'initiatives exemplaires comme Miss Saguenay-Lac-Saint-Jean.",
  },
  {
    titre: "Intégration par le sport",
    texte: "Santé et vivre-ensemble, notamment via la Coupe d'Afrique des Nations montréalaise.",
  },
  {
    titre: "Développement durable",
    texte: "Initiatives éco-citoyennes au sein des projets communautaires.",
  },
  {
    titre: "Représentations à l'international",
    texte: "Bureaux, antennes et comités de liaison dans différents pays d'Afrique.",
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
        <div className="grid gap-1 sm:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden">
            <Image
              src="/images/poignee-de-main-partenaires.webp"
              alt="Poignée de main entre deux partenaires en Afrique"
              fill
              sizes="(min-width: 1152px) 550px, (min-width: 640px) 50vw, 100vw"
              className="object-cover grayscale transition duration-500 hover:grayscale-0"
            />
          </div>
          <div className="relative aspect-[4/3] overflow-hidden">
            <Image
              src="/images/tissus-africains.webp"
              alt="Tissus traditionnels africains aux motifs colorés"
              fill
              sizes="(min-width: 1152px) 550px, (min-width: 640px) 50vw, 100vw"
              className="object-cover grayscale transition duration-500 hover:grayscale-0"
            />
          </div>
        </div>
        <p className="mt-4 text-center text-xs uppercase tracking-[0.2em] text-black/60">
          Un pont entre deux continents — partenariat & héritage culturel
        </p>
      </section>

      {/* 7 OBJECTIFS — liste éditoriale */}
      <section className="mx-auto max-w-5xl px-6 py-24">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">
              Notre feuille de route
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold text-aura-navy sm:text-4xl">
              Les 7 objectifs fondamentaux
            </h2>
            <p className="mt-4 text-black/60">
              Sept axes structurants pour bâtir des ponts durables entre le Canada et l&rsquo;Afrique.
            </p>
          </div>

          <ol>
            {axes.map((axe, i) => (
              <li key={axe.titre} className="flex gap-4 border-t border-black/10 py-6 first:pt-0">
                <span aria-hidden className="font-display shrink-0 text-3xl font-bold text-black/25">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-aura-navy">{axe.titre}</h3>
                  <p className="mt-1 text-sm text-black/60">{axe.texte}</p>
                </div>
              </li>
            ))}
          </ol>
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
