import Link from "next/link";
import { AccesRefuse, EnTeteAdmin, EtatVide, MessageFlash, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { LIBELLES_VISIBILITE } from "@/lib/contenu";
import { formaterDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function AdminActualitesPage({ searchParams }: PageProps<"/membres/administration/actualites">) {
  if (!(await sessionAvec("actualites.gerer"))) return <AccesRefuse />;
  const { message } = await searchParams;

  const articles = await prisma.article.findMany({
    orderBy: [{ statut: "asc" }, { publishedAt: "desc" }],
    include: { author: { select: { email: true, membre: { select: { prenom: true, nom: true } } } } },
  });

  return (
    <div>
      <EnTeteAdmin
        titre="Actualités"
        description="Rédigez, publiez et gérez les nouvelles de l'association."
        action={{ href: "/membres/administration/actualites/nouveau", libelle: "Nouvelle actualité" }}
      />
      <MessageFlash code={message} />

      {articles.length === 0 ? (
        <EtatVide titre="Aucune actualité pour le moment.">
          Commencez par{" "}
          <Link href="/membres/administration/actualites/nouveau" className="text-aura-navy underline">
            rédiger une première actualité
          </Link>
          .
        </EtatVide>
      ) : (
        <ul className="mt-6 divide-y divide-black/10 border-y border-black/10">
          {articles.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {a.statut === "BROUILLON" ? <Pastille couleur="or">Brouillon</Pastille> : <Pastille couleur="vert">Publié</Pastille>}
                  <Pastille couleur={a.visibilite === "PUBLIC" ? "navy" : "gris"}>{LIBELLES_VISIBILITE[a.visibilite]}</Pastille>
                </div>
                <p className="mt-1 truncate font-semibold text-aura-navy">{a.titre}</p>
                <p className="text-xs text-black/50">
                  {formaterDate(a.publishedAt)} ·{" "}
                  {a.author.membre ? `${a.author.membre.prenom} ${a.author.membre.nom}` : a.author.email}
                </p>
              </div>
              <div className="flex shrink-0 gap-4 text-sm">
                {a.slug && (
                  <Link href={`/actualites/${a.slug}`} className="text-black/60 underline underline-offset-2 hover:text-aura-navy">
                    {a.statut === "BROUILLON" ? "Aperçu" : "Voir"}
                  </Link>
                )}
                <Link
                  href={`/membres/administration/actualites/${a.id}`}
                  className="font-medium text-aura-navy underline underline-offset-2 hover:text-aura-red"
                >
                  Modifier
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
