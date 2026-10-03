import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enregistrerCotisationAction } from "./actions";

export default async function CotisationsPage({ searchParams }: PageProps<"/membres/administration/cotisations">) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <p className="text-black/60">Accès réservé aux administrateurs.</p>;
  }

  // Étape 4 : historique par année (?annee=AAAA), année en cours par défaut.
  const anneeCourante = new Date().getFullYear();
  const { annee: anneeParam } = await searchParams;
  const anneeDemandee = Number(Array.isArray(anneeParam) ? anneeParam[0] : anneeParam);
  const anneeActuelle =
    Number.isInteger(anneeDemandee) && anneeDemandee >= 2000 && anneeDemandee <= anneeCourante + 1
      ? anneeDemandee
      : anneeCourante;
  const anneesEnregistrees = await prisma.cotisation.findMany({ distinct: ["annee"], select: { annee: true } });
  const premiereAnnee = Math.min(anneeCourante, ...anneesEnregistrees.map((c) => c.annee));
  const anneesDisponibles = Array.from({ length: anneeCourante + 2 - premiereAnnee }, (_, i) => anneeCourante + 1 - i);
  const membres = await prisma.membre.findMany({
    include: { cotisations: { where: { annee: anneeActuelle } } },
    orderBy: { nom: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Adhésions & cotisations {anneeActuelle}</h1>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <form method="get" className="flex items-end gap-2">
          <label className="text-sm text-black/60">
            Année
            <select
              name="annee"
              defaultValue={anneeActuelle}
              className="ml-2 rounded-md border border-black/20 px-2 py-1 text-aura-navy"
            >
              {anneesDisponibles.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="rounded-md border border-aura-navy px-3 py-1 text-sm text-aura-navy">
            Afficher
          </button>
        </form>
        <a
          href={`/api/administration/export/cotisations?annee=${anneeActuelle}`}
          className="text-sm text-aura-navy underline"
        >
          Exporter {anneeActuelle} (CSV)
        </a>
      </div>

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
