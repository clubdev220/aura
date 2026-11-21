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
              <Link href={`/fondateurs/${f.slug}`} className="group block text-center">
                <div className="relative mx-auto aspect-square w-44 overflow-hidden rounded-full border-2 border-aura-gold bg-black/[.06]">
                  <Image
                    src={f.photo}
                    alt={`${f.prenom} ${f.nom}`}
                    fill
                    sizes="176px"
                    style={{ objectPosition: `50% ${f.cadrage ?? "0%"}` }}
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <p
                  title={f.poste}
                  className="mt-6 line-clamp-2 text-[11px] font-semibold uppercase leading-relaxed tracking-[0.18em] text-aura-gold-dark"
                >
                  {f.poste}
                </p>
                <h2 className="font-display mt-1.5 line-clamp-2 text-lg font-bold leading-snug text-aura-navy">
                  {f.prenom} {f.nom}
                </h2>
                <div className="mx-auto mt-3 h-px w-10 bg-aura-gold/70" />
                {f.resume && (
                  <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-black/60">{f.resume}</p>
                )}
                <span className="mt-5 inline-flex items-center gap-1.5 border-2 border-aura-navy px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-aura-navy transition-colors group-hover:bg-aura-navy group-hover:text-white">
                  Lire la biographie
                  <BookOpen size={14} aria-hidden />
                </span>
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
