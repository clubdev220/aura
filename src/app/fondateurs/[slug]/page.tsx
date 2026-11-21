import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { metadataPage } from "@/lib/seo";
import { FONDATEURS, trouverFondateur } from "@/lib/fondateurs";

export const dynamicParams = false;

export function generateStaticParams() {
  return FONDATEURS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/fondateurs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const fondateur = trouverFondateur(slug);
  if (!fondateur) return { title: "Fondateur introuvable", robots: { index: false } };
  return metadataPage({
    titre: `${fondateur.prenom} ${fondateur.nom} - ${fondateur.poste}`,
    description: (fondateur.resume || fondateur.bio[0] || "").slice(0, 155),
    chemin: `/fondateurs/${fondateur.slug}`,
  });
}

export default async function FondateurPage({ params }: PageProps<"/fondateurs/[slug]">) {
  const { slug } = await params;
  const fondateur = trouverFondateur(slug);
  if (!fondateur) notFound();

  const nomComplet = `${fondateur.prenom} ${fondateur.nom}`;

  return (
    <article className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
      <Link href="/fondateurs" className="text-sm text-black/60 transition-colors hover:text-black/70">
        ← Tous les fondateurs
      </Link>

      <div className="mt-10 text-center">
        <div className="relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-full border-2 border-aura-gold bg-black/[.06]">
          <Image
            src={fondateur.photo}
            alt={nomComplet}
            fill
            sizes="(min-width: 640px) 320px, 90vw"
            style={{ objectPosition: `50% ${fondateur.cadrage ?? "0%"}` }}
            className="object-cover"
            priority
          />
        </div>

        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">
          {fondateur.poste}
        </p>
        <h1 className="font-display mt-3 text-3xl font-bold leading-tight text-aura-navy sm:text-4xl">
          {nomComplet}
        </h1>
        <div className="mx-auto mt-6 h-1 w-16 bg-aura-gold" />
      </div>

      <div className="mt-10">
        {fondateur.resume && (
          <p className="text-justify text-base font-medium leading-relaxed text-black/75">
            {fondateur.resume}
          </p>
        )}
        {fondateur.bio.slice(fondateur.resume ? 0 : 1).map((paragraphe, i) => (
          <p key={i} className="mt-5 text-justify text-sm leading-relaxed text-black/60">
            {paragraphe}
          </p>
        ))}
      </div>

      {fondateur.citation && (
        <blockquote className="mt-10 border-t-2 border-aura-gold/50 pt-6 text-center">
          <p className="font-display text-lg italic leading-relaxed text-aura-navy">
            « {fondateur.citation} »
          </p>
        </blockquote>
      )}

      <div className="mt-14 border-t border-black/10 pt-8 text-center">
        <Link
          href="/fondateurs"
          className="inline-block border-2 border-aura-navy px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-aura-navy transition-colors hover:bg-aura-navy hover:text-white"
        >
          Découvrir les autres fondateurs
        </Link>
      </div>
    </article>
  );
}
