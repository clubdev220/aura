import { LIBELLES_STATUT_MEMBRE } from "@/lib/adhesion";
import { filtreMandatActif } from "@/lib/conseil";
import { LIBELLES_POSTE } from "@/lib/contenu";
import { prisma } from "@/lib/prisma";

export default async function AnnuairePage() {
  const membres = await prisma.membre.findMany({
    include: { rolesCA: { where: filtreMandatActif(new Date()) } },
    orderBy: [{ categorie: "asc" }, { nom: "asc" }],
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Annuaire des membres</h1>

      <div className="mt-6 overflow-x-auto rounded-lg border border-black/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[.03] text-black/60">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Poste au C.A.</th>
            </tr>
          </thead>
          <tbody>
            {membres.map((m) => (
              <tr key={m.id} className="border-t border-black/5">
                <td className="px-4 py-3 font-medium text-aura-navy">
                  {m.prenom} {m.nom}
                </td>
                <td className="px-4 py-3">{m.categorie === "FONDATEUR" ? "Fondateur" : "Actif"}</td>
                <td className="px-4 py-3">{LIBELLES_STATUT_MEMBRE[m.statut]}</td>
                <td className="px-4 py-3">{m.rolesCA.map((r) => LIBELLES_POSTE[r.poste]).join(", ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {membres.length === 0 && (
          <p className="px-4 py-6 text-center text-black/60">Aucun membre enregistré pour le moment.</p>
        )}
      </div>
    </div>
  );
}
