import Image from "next/image";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { metadataPage } from "@/lib/seo";
import { WeavePattern } from "@/components/weave-pattern";
import { FONDATEURS } from "@/lib/fondateurs";

export const metadata = metadataPage({
  titre: "Nos fondateurs",
  description:
    "L'équipe fondatrice de L&apos;AURA : les personnes qui ont lancé la transition partenariale entre le Canada, le Québec et l'Afrique.",
  chemin: "/fondateurs",
});

export default function FondateursPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Equipe fondatrice</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">A l&apos;origine d&apos;une vision commune</h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
            Derrière L&apos;AURA, des femmes et des hommes unis par une même ambition : faire du partenariat
            entre le Canada et l&apos;Afrique un levier de développement, de partage des savoirs et d&apos;opportunités durables.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-20">
        <ul className="grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {FONDATEURS.map((f) => (
            <li key={f.slug}>
              <Link href={`/fondateurs/${f.slug}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-black/[.06]">
                  <Image
                    src={f.photo}
                    alt={`${f.prenom} ${f.nom}`}
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-5 flex h-9 items-end">
                  <p
                    title={f.poste}
                    className="line-clamp-2 text-xs font-semibold uppercase leading-tight tracking-[0.15em] text-aura-gold-dark"
                  >
                    {f.poste}
                  </p>
                </div>
                <h2 className="font-display mt-1 min-h-[50px] line-clamp-2 text-xl font-bold leading-tight text-aura-navy">
                  {f.prenom} {f.nom}
                </h2>
                {f.resume && (
                  <p className="mt-3 text-sm leading-relaxed text-black/60 line-clamp-4">{f.resume}</p>
                )}
                {f.citation && (
                  <blockquote className="mt-3 border-l-2 border-aura-gold/60 pl-3">
                    <p className="font-display text-sm italic leading-relaxed text-aura-navy line-clamp-3">
                      « {f.citation} »
                    </p>
                  </blockquote>
                )}
                <div className="mt-4 text-center">
                  <span className="inline-flex items-center gap-1.5 border-2 border-aura-navy px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-aura-navy transition-colors group-hover:bg-aura-navy group-hover:text-white">
                    Lire la biographie
                    <BookOpen size={14} aria-hidden />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-14 text-sm text-black/60">
          En savoir plus sur{" "}
          <Link href="/a-propos" className="text-aura-navy underline underline-offset-4 hover:text-black/60">
            notre gouvernance
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
