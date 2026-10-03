import Link from "next/link";
import { MessageFlash } from "@/components/admin/ui";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { creerMembreAction, changerStatutMembreAction } from "./actions";

export default async function AdministrationPage({ searchParams }: PageProps<"/membres/administration">) {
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
      <MessageFlash code={(await searchParams).message} />
      <p className="mt-2 text-sm text-black/60">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- téléchargement de fichier, pas une page */}
        <a href="/api/administration/export/membres" className="text-aura-navy underline">
          Exporter la liste (CSV)
        </a>
      </p>

      <section className="mt-8 rounded-lg border border-black/10 p-5">
        <h2 className="font-semibold text-aura-navy">Ajouter un membre</h2>
        <form action={creerMembreAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="prenom" placeholder="Prénom" required className="rounded-md border border-black/20 px-3 py-2" />
          <input name="nom" placeholder="Nom" required className="rounded-md border border-black/20 px-3 py-2" />
          <input
            name="email"
            type="email"
            placeholder="Courriel"
            required
            className="rounded-md border border-black/20 px-3 py-2 sm:col-span-2"
          />
          <select name="categorie" className="rounded-md border border-black/20 px-3 py-2">
            <option value="ACTIF">Membre actif</option>
            <option value="FONDATEUR">Membre fondateur</option>
          </select>
          <input
            name="motDePasse"
            type="text"
            placeholder="Mot de passe temporaire (8+ caractères)"
            required
            minLength={8}
            className="rounded-md border border-black/20 px-3 py-2"
          />
          <button
            type="submit"
            className="rounded-md bg-aura-navy px-4 py-2 font-semibold text-white hover:opacity-90 sm:col-span-2"
          >
            Créer le membre
          </button>
        </form>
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
                <td className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3">
                  <Link href={`/membres/administration/membres/${m.id}`} className="text-aura-navy underline">
                    Modifier
                  </Link>
                  <form
                    action={changerStatutMembreAction.bind(
                      null,
                      m.id,
                      m.statut === "ACTIF" ? "INACTIF" : "ACTIF",
                    )}
                  >
                    <button className="text-aura-navy underline">
                      {m.statut === "ACTIF" ? "Désactiver" : "Réactiver"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
