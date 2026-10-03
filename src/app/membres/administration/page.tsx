import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BoutonStatutMembre, FormulaireCreationMembre } from "./formulaires";

export default async function AdministrationPage() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <p className="text-black/60">Accès réservé aux administrateurs.</p>;
  }

  const membres = await prisma.membre.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Gestion des membres</h1>

      <section className="mt-8 rounded-lg border border-black/10 p-5">
        <h2 className="font-semibold text-aura-navy">Ajouter un membre</h2>
        <FormulaireCreationMembre />
      </section>

      <section className="mt-8 overflow-x-auto rounded-lg border border-black/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[.03] text-black/60">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Courriel</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Action</th>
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
                <td className="px-4 py-3">{m.statut === "ACTIF" ? "Actif" : "Inactif"}</td>
                <td className="px-4 py-3">
                  <BoutonStatutMembre membreId={m.id} statut={m.statut} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
