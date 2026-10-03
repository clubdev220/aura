import Link from "next/link";
import { redirect } from "next/navigation";
import { EtatVide, Pastille } from "@/components/admin/ui";
import { sessionMembre, visibilitesAutorisees } from "@/lib/autorisation";
import { formaterDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ActualitesMembresPage() {
  const session = await sessionMembre();
  if (!session) redirect("/connexion?callbackUrl=/membres/actualites");

  const articles = await prisma.article.findMany({
    where: { statut: "PUBLIE", visibilite: { in: visibilitesAutorisees(session) } },
    orderBy: { publishedAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Actualités</h1>
      <p className="mt-1 text-sm text-black/60">Annonces publiques et nouvelles réservées aux membres.</p>

      {articles.length === 0 ? (
        <EtatVide titre="Aucune actualité publiée pour le moment." />
      ) : (
        <ul className="mt-6 divide-y divide-black/10 border-y border-black/10">
          {articles.map((a) => (
            <li key={a.id} className="py-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-black/60">{formaterDate(a.publishedAt)}</span>
                {a.visibilite === "MEMBRES" && <Pastille couleur="vert">Membres</Pastille>}
                {a.visibilite === "ADMIN" && <Pastille couleur="rouge">Administrateurs</Pastille>}
              </div>
              <Link href={`/actualites/${a.slug ?? a.id}`} className="font-display mt-1 block text-lg font-bold text-aura-navy hover:text-aura-red">
                {a.titre}
              </Link>
              {a.resume && <p className="mt-1 text-sm text-black/60">{a.resume}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
