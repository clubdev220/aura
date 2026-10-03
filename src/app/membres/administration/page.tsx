import { LIBELLES_STATUT_MEMBRE } from "@/lib/adhesion";
import Link from "next/link";
import { AccesRefuse, MessageFlash, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { peutGererCompte } from "@/lib/garde-fous";
import { aPermission, LIBELLES_ROLE } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { BoutonStatutMembre, FormulaireCreationMembre } from "./formulaires";

export default async function AdministrationPage({ searchParams }: PageProps<"/membres/administration">) {
  const session = await sessionAvec("membres.voir");
  if (!session) return <AccesRefuse />;
  const peutModifier = aPermission(session.user.role, "membres.modifier");
  const peutExporter = aPermission(session.user.role, "export.membres");

  const membres = await prisma.membre.findMany({
    include: { user: { select: { email: true, role: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Gestion des membres</h1>
      <MessageFlash code={(await searchParams).message} />
      {peutExporter && (
        <p className="mt-2 text-sm text-black/60">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- téléchargement de fichier, pas une page */}
          <a href="/api/administration/export/membres" className="text-aura-navy underline">
            Exporter la liste (CSV)
          </a>
        </p>
      )}

      {peutModifier && (
        <section className="mt-8 rounded-lg border border-black/10 p-5">
          <h2 className="font-semibold text-aura-navy">Ajouter un membre</h2>
          <FormulaireCreationMembre />
        </section>
      )}

      <section className="mt-8 overflow-x-auto rounded-lg border border-black/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[.03] text-black/60">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Courriel</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Rôle</th>
              {peutModifier && <th className="px-4 py-3">Action</th>}
            </tr>
          </thead>
          <tbody>
            {membres.map((m) => (
              <tr key={m.id} className="border-t border-black/5">
                <td className="px-4 py-3 font-medium text-aura-navy">
                  {m.prenom} {m.nom}
                </td>
                <td className="px-4 py-3">{m.user.email}</td>
                <td className="px-4 py-3">{m.categorie === "FONDATEUR" ? "Fondateur" : "Actif"}</td>
                <td className="px-4 py-3">{LIBELLES_STATUT_MEMBRE[m.statut]}</td>
                <td className="px-4 py-3">
                  <Pastille couleur={m.user.role === "MEMBRE" ? "gris" : m.user.role === "ADMIN" ? "navy" : "or"}>
                    {LIBELLES_ROLE[m.user.role]}
                  </Pastille>
                </td>
                {peutModifier && (
                  <td className="px-4 py-3">
                    {peutGererCompte(session, m.user.role) ? (
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <Link href={`/membres/administration/membres/${m.id}`} className="text-aura-navy underline">
                          Modifier
                        </Link>
                        <BoutonStatutMembre membreId={m.id} statut={m.statut} />
                      </div>
                    ) : (
                      <span className="text-xs text-black/50">Réservé aux administrateurs</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
