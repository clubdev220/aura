import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enregistrerCotisationAction } from "./actions";

export default async function CotisationsPage() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <p className="text-black/60">Accès réservé aux administrateurs.</p>;
  }

  const anneeActuelle = new Date().getFullYear();
  const membres = await prisma.membre.findMany({
    include: { cotisations: { where: { annee: anneeActuelle } } },
    orderBy: { nom: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Adhésions & cotisations {anneeActuelle}</h1>

      <div className="mt-8 overflow-x-auto rounded-lg border border-black/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[.03] text-black/60">
            <tr>
              <th className="px-4 py-3">Membre</th>
              <th className="px-4 py-3">Montant</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Mettre à jour</th>
            </tr>
          </thead>
          <tbody>
            {membres.map((m) => {
              const cotisation = m.cotisations[0];
              return (
                <tr key={m.id} className="border-t border-black/5 align-top">
                  <td className="px-4 py-3 font-medium text-aura-navy">
                    {m.prenom} {m.nom}
                  </td>
                  <td className="px-4 py-3">{cotisation ? `${cotisation.montant} $` : "—"}</td>
                  <td className="px-4 py-3">
                    {cotisation
                      ? cotisation.statut === "PAYEE"
                        ? "Payée"
                        : cotisation.statut === "EN_RETARD"
                          ? "En retard"
                          : "En attente"
                      : "Non enregistrée"}
                  </td>
                  <td className="px-4 py-3">
                    <form action={enregistrerCotisationAction} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="membreId" value={m.id} />
                      <input type="hidden" name="annee" value={anneeActuelle} />
                      <input
                        name="montant"
                        placeholder="Montant"
                        defaultValue={cotisation?.montant.toString() ?? ""}
                        className="w-24 rounded-md border border-black/20 px-2 py-1"
                      />
                      <select
                        name="statut"
                        defaultValue={cotisation?.statut ?? "EN_ATTENTE"}
                        className="rounded-md border border-black/20 px-2 py-1"
                      >
                        <option value="EN_ATTENTE">En attente</option>
                        <option value="PAYEE">Payée</option>
                        <option value="EN_RETARD">En retard</option>
                      </select>
                      <button type="submit" className="rounded-md bg-aura-navy px-3 py-1 text-white">
                        Enregistrer
                      </button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
