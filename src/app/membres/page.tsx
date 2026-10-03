import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function TableauDeBordPage() {
  const session = await auth();
  const membre = await prisma.membre.findUnique({
    where: { userId: session!.user.id },
    include: { rolesCA: true, cotisations: { orderBy: { annee: "desc" } } },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Tableau de bord</h1>

      {!membre ? (
        <p className="mt-6 text-black/60">
          Aucun profil de membre n&rsquo;est encore associé à ce compte. Contactez un administrateur.
        </p>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-black/10 p-5">
            <p className="text-sm text-black/60">Membre</p>
            <p className="mt-1 text-lg font-semibold text-aura-navy">
              {membre.prenom} {membre.nom}
            </p>
            <p className="mt-1 text-sm text-black/60">
              Catégorie : {membre.categorie === "FONDATEUR" ? "Fondateur" : "Actif"} · Statut :{" "}
              {membre.statut === "ACTIF" ? "Actif" : "Inactif"}
            </p>
            {membre.rolesCA.length > 0 && (
              <p className="mt-2 text-sm text-black/60">
                Poste(s) au C.A. : {membre.rolesCA.map((r) => r.poste).join(", ")}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-black/10 p-5">
            <p className="text-sm text-black/60">Cotisations</p>
            {membre.cotisations.length === 0 ? (
              <p className="mt-2 text-sm text-black/60">Aucune cotisation enregistrée.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {membre.cotisations.map((c) => (
                  <li key={c.id} className="flex justify-between">
                    <span>{c.annee}</span>
                    <span
                      className={
                        c.statut === "PAYEE"
                          ? "text-aura-green"
                          : c.statut === "EN_RETARD"
                            ? "text-aura-red"
                            : "text-aura-gold"
                      }
                    >
                      {c.statut === "PAYEE" ? "Payée" : c.statut === "EN_RETARD" ? "En retard" : "En attente"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
