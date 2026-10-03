import { redirect } from "next/navigation";
import { EtatVide, Pastille } from "@/components/admin/ui";
import { sessionMembre } from "@/lib/autorisation";
import { estEquipe } from "@/lib/permissions";
import { formaterTaille } from "@/lib/contenu";
import { formaterDate } from "@/lib/dates";
import { extensionDe } from "@/lib/documents";
import { prisma } from "@/lib/prisma";

export default async function DocumentsMembresPage() {
  const session = await sessionMembre();
  if (!session) redirect("/connexion?callbackUrl=/membres/documents");

  const documents = await prisma.document.findMany({
    where: estEquipe(session.user.role) ? {} : { visibilite: { in: ["PUBLIC", "MEMBRES"] } },
    orderBy: [{ categorie: "asc" }, { createdAt: "desc" }],
    select: { id: true, titre: true, categorie: true, description: true, visibilite: true, taille: true, createdAt: true, cheminFichier: true },
  });

  const groupes = new Map<string, typeof documents>();
  for (const d of documents) {
    const cle = d.categorie ?? "Autres documents";
    groupes.set(cle, [...(groupes.get(cle) ?? []), d]);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Documents internes</h1>
      <p className="mt-1 text-sm text-black/60">Ressources réservées aux membres de L&rsquo;AURA. Merci de ne pas les diffuser.</p>

      {documents.length === 0 ? (
        <EtatVide titre="Aucun document disponible pour le moment." />
      ) : (
        [...groupes.entries()].map(([categorie, docs]) => (
          <section key={categorie} className="mt-8">
            <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-aura-gold">{categorie}</h2>
            <ul className="mt-3 divide-y divide-black/10 border-y border-black/10">
              {docs.map((d) => (
                <li key={d.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <a href={`/api/documents/${d.id}`} target="_blank" rel="noopener" className="font-semibold text-aura-navy hover:text-aura-red">
                      {d.titre}
                    </a>
                    {d.visibilite === "ADMIN" && (
                      <span className="ml-2">
                        <Pastille couleur="rouge">Administrateurs</Pastille>
                      </span>
                    )}
                    {d.description && <p className="mt-1 text-sm text-black/60">{d.description}</p>}
                    <p className="mt-1 text-xs text-black/50">
                      {extensionDe(d.cheminFichier).toUpperCase()} · {formaterTaille(d.taille)} · ajouté le {formaterDate(d.createdAt)}
                    </p>
                  </div>
                  <a
                    href={`/api/documents/${d.id}?telecharger=1`}
                    className="shrink-0 rounded-md border border-aura-navy px-3 py-1.5 text-center text-sm font-semibold text-aura-navy hover:bg-aura-navy hover:text-white"
                  >
                    Télécharger
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
