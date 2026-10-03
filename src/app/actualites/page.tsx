import Link from "next/link";
import { connection } from "next/server";
import { WeavePattern } from "@/components/weave-pattern";
import { formaterDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ActualitesPage() {
  await connection();
  const articles = await prisma.article.findMany({
    where: { visibilite: "PUBLIC", statut: "PUBLIE" },
    orderBy: { publishedAt: "desc" },
  });

  return (
    <div>
      <section className="relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">À suivre</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">Actualités de L&rsquo;AURA</h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
            Retrouvez les annonces, événements et avancées de notre plan d&rsquo;action stratégique.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-24">
        {articles.length === 0 ? (
          <div className="border border-dashed border-black/20 py-20 text-center">
            <p className="font-display text-xl text-black/60">Aucune actualité publiée pour le moment.</p>
            <p className="mt-2 text-sm text-black/60">Revenez bientôt pour suivre nos prochaines annonces.</p>
          </div>
        ) : (
          <div>
            {articles.map((article) => {
              const href = `/actualites/${article.slug ?? article.id}`;
              const extrait =
                article.resume ?? (article.contenu.length > 280 ? `${article.contenu.slice(0, 280).trimEnd()}…` : article.contenu);
              return (
                <article key={article.id} className="border-t border-black/10 py-10 first:border-0 first:pt-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-black/60">{formaterDate(article.publishedAt)}</p>
                  <h2 className="font-display mt-2 text-2xl font-bold text-aura-navy">
                    <Link href={href} className="hover:text-aura-red">
                      {article.titre}
                    </Link>
                  </h2>
                  <p className="mt-3 whitespace-pre-line text-black/60">{extrait}</p>
                  <Link href={href} className="mt-4 inline-block text-sm font-semibold text-aura-navy underline underline-offset-4 hover:text-aura-red">
                    Lire la suite<span className="sr-only"> : {article.titre}</span>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
