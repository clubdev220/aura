import Link from "next/link";
import { metadataPage } from "@/lib/seo";
import { PhotoHero } from "@/components/photo-hero";
import { WeavePattern } from "@/components/weave-pattern";

export const metadata = metadataPage({
  titre: "Qui sommes-nous",
  description:
    "L'AURA - Transition Partenariale : organisation à but non lucratif, apolitique et d'utilité publique basée au Québec. Nos valeurs et notre gouvernance.",
  chemin: "/a-propos",
});

const valeurs = [
  {
    titre: "Apolitique",
    texte: "Une organisation d'utilité publique, collaborant avec les institutions d'État, jamais avec des partis.",
  },
  {
    titre: "Codéveloppement",
    texte: "Des partenariats à bénéfices partagés entre le Canada et l'Afrique, jamais à sens unique.",
  },
  {
    titre: "Gouvernance démocratique",
    texte: "Un membre, une voix. Les décisions majeures sont prises en assemblée par les membres actifs.",
  },
  {
    titre: "Excellence",
    texte: "Un standard élevé dans chacune de nos initiatives culturelles, économiques et sportives.",
  },
];

const gouvernance: { titre: string; texte: string; lien?: { href: string; label: string } }[] = [
  {
    titre: "Membres Fondateurs et Actifs",
    texte: "Une catégorie unique de membres, formée d'une équipe initiale de 11 personnes.",
    lien: { href: "/fondateurs", label: "Découvrir nos fondateurs" },
  },
  {
    titre: "Conseil d'administration",
    texte: "De 3 à 11 administrateurs élus par l'assemblée des membres, avec un quorum à la majorité simple.",
  },
  {
    titre: "Assemblée générale annuelle",
    texte: "Tenue dans les 6 mois suivant la clôture de l'exercice financier, décisions à majorité (50 % + 1).",
  },
];

export default function AProposPage() {
  return (
    <div>
      <PhotoHero
        src="/images/chateau-frontenac-quebec.webp"
        alt="Château Frontenac et la ville de Québec"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Qui sommes-nous</p>
        <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">
          Une organisation à but non lucratif, apolitique et d&rsquo;utilité publique
        </h1>
        <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
          L&rsquo;AURA - Transition Partenariale est incorporée au Canada, siège social au Québec, et
          dédiée au rayonnement économique, culturel et sportif entre le Canada et l&rsquo;Afrique.
        </p>
        <div className="mt-9">
          <Link
            href="/fondateurs"
            className="inline-block border-2 border-aura-gold bg-aura-gold px-6 py-3 text-xs font-semibold uppercase tracking-wide text-aura-navy transition-colors hover:bg-transparent hover:text-aura-gold"
          >
            Découvrir nos fondateurs
          </Link>
        </div>
      </PhotoHero>

      <section className="mx-auto max-w-5xl px-6 py-24">
        <div className="mb-14 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">Nos valeurs</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-aura-navy">Ce qui nous guide</h2>
        </div>
        <div className="grid gap-x-10 sm:grid-cols-2">
          {valeurs.map((v, i) => (
            <div
              key={v.titre}
              className={`border-t border-black/10 py-7 ${i < 2 ? "sm:pt-0 sm:first:border-0" : ""}`}
            >
              <h3 className="font-display text-xl font-bold text-aura-navy">{v.titre}</h3>
              <p className="mt-2 text-sm text-black/60">{v.texte}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-black/[.03] py-24">
        <WeavePattern className="text-aura-navy" opacity={0.05} />
        <div className="relative mx-auto max-w-5xl px-6">
          <div className="mb-14 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">Gouvernance</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-aura-navy">
              Comment L&rsquo;AURA est gouvernée
            </h2>
          </div>
          <div className="grid gap-10 sm:grid-cols-3">
            {gouvernance.map((g) => (
              <div key={g.titre} className="border-t-2 border-aura-navy pt-5">
            <h3 className="font-semibold text-aura-navy">{g.titre}</h3>
            <p className="mt-2 text-sm text-black/60">{g.texte}</p>
            {g.lien && (
              <Link
                href={g.lien.href}
                className="mt-3 inline-block text-sm font-medium text-aura-navy underline underline-offset-4 hover:text-black/60"
              >
                {g.lien.label}
              </Link>
            )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
