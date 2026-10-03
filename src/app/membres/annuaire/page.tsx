import Link from "next/link";
import { Pastille } from "@/components/admin/ui";
import { filtreMandatActif } from "@/lib/conseil";
import { LIBELLES_POSTE } from "@/lib/contenu";
import { prisma } from "@/lib/prisma";

export default async function AnnuairePage() {
  // Membres actifs seulement ; les coordonnées n'apparaissent qu'avec l'accord de chacun (Charte, art. 3).
  const membres = await prisma.membre.findMany({
    where: { statut: "ACTIF" },
    include: { rolesCA: { where: filtreMandatActif(new Date()) }, user: { select: { email: true } } },
    orderBy: [{ nom: "asc" }, { prenom: "asc" }],
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-aura-navy">Annuaire des membres</h1>
      <p className="mt-2 max-w-3xl text-sm text-black/60">
        Ces informations sont strictement confidentielles : conformément à la Charte de confidentialité de L&rsquo;AURA, elles ne doivent
        pas être transmises à l&rsquo;extérieur de l&rsquo;organisation. Chaque membre choisit les coordonnées qu&rsquo;il partage depuis{" "}
        <Link href="/membres/compte" className="text-aura-navy underline">
          Mon compte
        </Link>
        .
      </p>

      <div className="mt-6 overflow-x-auto rounded-lg border border-black/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[.03] text-black/60">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Poste au C.A.</th>
              <th className="px-4 py-3">Ville · organisation</th>
              <th className="px-4 py-3">Coordonnées</th>
            </tr>
          </thead>
          <tbody>
            {membres.map((m) => {
              const profil = m.annuaireProfil ? [m.ville, m.organisation].filter(Boolean).join(" · ") : "";
              return (
                <tr key={m.id} className="border-t border-black/5 align-top">
                  <td className="px-4 py-3">
                    <span className="font-medium text-aura-navy">
                      {m.prenom} {m.nom}
                    </span>
                    {m.categorie === "FONDATEUR" && (
                      <span className="ml-2">
                        <Pastille couleur="or">Fondateur</Pastille>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{m.rolesCA.map((r) => LIBELLES_POSTE[r.poste]).join(", ") || "—"}</td>
                  <td className="px-4 py-3">{profil || <span className="text-black/40">—</span>}</td>
                  <td className="px-4 py-3">
                    {m.annuaireCourriel && (
                      <a href={`mailto:${m.user.email}`} className="block text-aura-navy underline">
                        {m.user.email}
                      </a>
                    )}
                    {m.annuaireTelephone && m.telephone && (
                      <a href={`tel:${m.telephone.replace(/[^0-9+]/g, "")}`} className="block text-aura-navy">
                        {m.telephone}
                      </a>
                    )}
                    {!m.annuaireCourriel && !(m.annuaireTelephone && m.telephone) && <span className="text-black/40">Non partagées</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {membres.length === 0 && <p className="px-4 py-6 text-center text-black/60">Aucun membre enregistré pour le moment.</p>}
      </div>
    </div>
  );
}
