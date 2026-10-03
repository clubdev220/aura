import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CorpsTexte } from "@/components/contenu/corps-texte";
import { sessionMembre } from "@/lib/autorisation";
import { aPermission, estEquipe } from "@/lib/permissions";
import { formaterDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

type Acces = "ok" | "connexion-requise" | "introuvable";

/** Charge l'article et détermine si le visiteur courant peut le lire. */
const chargerArticle = cache(async (slug: string) => {
  const article = await prisma.article.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: { author: { select: { membre: { select: { prenom: true, nom: true } } } } },
  });
  if (!article) return { article: null, acces: "introuvable" as Acces, estAdmin: false };

  const session = await sessionMembre();
  const estAdmin = aPermission(session?.user.role, "actualites.gerer");
  let acces: Acces = "ok";
  if (article.statut === "BROUILLON" && !estAdmin) acces = "introuvable";
  else if (article.visibilite === "ADMIN" && !estEquipe(session?.user.role)) acces = "introuvable";
  else if (article.visibilite === "MEMBRES" && !session) acces = "connexion-requise";
  return { article, acces, estAdmin };
});

export async function generateMetadata({ params }: PageProps<"/actualites/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { article, acces } = await chargerArticle(slug);
  if (!article || acces !== "ok") return { title: "Actualités", robots: { index: false } };
  return {
    title: article.titre,
    description: article.resume ?? undefined,
    robots: article.visibilite === "PUBLIC" && article.statut === "PUBLIE" ? undefined : { index: false },
  };
}

export default async function ArticlePage({ params }: PageProps<"/actualites/[slug]">) {
  const { slug } = await params;
  const { article, acces, estAdmin } = await chargerArticle(slug);

  if (!article || acces === "introuvable") notFound();

  if (acces === "connexion-requise") {
    return (
      <section className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Contenu réservé</p>
        <h1 className="font-display mt-4 text-3xl font-bold text-aura-navy">Cette actualité est réservée aux membres</h1>
        <p className="mt-4 text-black/60">Connectez-vous à votre espace membre pour la consulter.</p>
        <Link
          href={`/connexion?callbackUrl=${encodeURIComponent(`/actualites/${slug}`)}`}
          className="mt-8 inline-block rounded-md bg-aura-navy px-5 py-2.5 font-semibold text-white hover:opacity-90"
        >
          Se connecter
        </Link>
      </section>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      {estAdmin && (article.statut === "BROUILLON" || article.visibilite !== "PUBLIC") && (
        <p className="mb-8 border-l-4 border-aura-gold bg-aura-gold/10 px-4 py-3 text-sm text-aura-navy">
          {article.statut === "BROUILLON"
            ? "Aperçu d'un brouillon : cette actualité n'est pas encore publiée."
            : article.visibilite === "MEMBRES"
              ? "Actualité réservée aux membres connectés."
              : "Actualité visible uniquement par les administrateurs."}{" "}
          <Link href={`/membres/administration/actualites/${article.id}`} className="underline">
            Modifier
          </Link>
        </p>
      )}
      {!estAdmin && article.visibilite === "MEMBRES" && (
        <p className="mb-8 text-xs font-semibold uppercase tracking-[0.2em] text-aura-green">Réservé aux membres</p>
      )}

      <Link href={article.visibilite === "PUBLIC" ? "/actualites" : "/membres/actualites"} className="text-sm text-black/60 hover:text-aura-navy">
        ← Toutes les actualités
      </Link>
      <p className="mt-8 text-xs font-semibold uppercase tracking-wide text-black/60">{formaterDate(article.publishedAt)}</p>
      <h1 className="font-display mt-3 text-3xl font-bold text-aura-navy sm:text-4xl">{article.titre}</h1>
      {article.author.membre && (
        <p className="mt-3 text-sm text-black/60">
          Par {article.author.membre.prenom} {article.author.membre.nom}
        </p>
      )}
      {article.resume && <p className="mt-8 border-l-2 border-aura-gold pl-4 text-lg text-black/70">{article.resume}</p>}
      <CorpsTexte texte={article.contenu} className="mt-8 text-black/80" />
    </article>
  );
}
