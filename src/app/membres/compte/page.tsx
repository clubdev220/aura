import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FormulaireMotDePasse } from "./formulaire-mot-de-passe";
import { FormulaireProfil } from "./formulaire-profil";
import { FormulaireConfidentialite } from "./formulaire-confidentialite";
import { filtreMandatActif } from "@/lib/conseil";
import { FormulaireNotifications } from "./formulaire-notifications";

export const metadata: Metadata = { title: "Mon compte" };

export default async function ComptePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion?callbackUrl=/membres/compte");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      email: true,
      membre: {
        select: {
          prenom: true,
          nom: true,
          telephone: true,
          annuaireCourriel: true,
          annuaireTelephone: true,
          annuaireProfil: true,
          conseilNomPublic: true,
          notifEvenements: true,
          notifActualites: true,
          notifDocuments: true,
          rolesCA: { where: filtreMandatActif(new Date()), select: { id: true } },
        },
      },
    },
  });
  if (!user) redirect("/connexion");

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-aura-navy">Mon compte</h1>

      <section aria-labelledby="titre-profil" className="mt-8 border-t-2 border-aura-navy pt-6">
        <h2 id="titre-profil" className="text-lg font-semibold text-aura-navy">
          Profil
        </h2>
        <p className="mt-1 text-sm text-black/60">
          Courriel de connexion : <span className="font-medium text-aura-navy">{user.email}</span>. Pour le
          modifier, adressez-vous à un administrateur.
        </p>
        <div className="mt-5">
          {user.membre ? (
            <FormulaireProfil profil={user.membre} />
          ) : (
            <p className="text-sm text-black/60">
              Aucun profil de membre n&rsquo;est encore associé à ce compte. Contactez un administrateur.
            </p>
          )}
        </div>
      </section>

      {user.membre && (
        <section aria-labelledby="titre-confidentialite" className="mt-12 border-t-2 border-aura-navy pt-6">
          <h2 id="titre-confidentialite" className="text-lg font-semibold text-aura-navy">
            Confidentialité
          </h2>
          <p className="mt-1 text-sm text-black/60">
            Par défaut, vos coordonnées ne sont visibles que de l&rsquo;administration. Choisissez ce que vous partagez avec les autres
            membres.
          </p>
          <div className="mt-5">
            <FormulaireConfidentialite choix={user.membre} estDirigeant={user.membre.rolesCA.length > 0} />
          </div>
        </section>
      )}

      {user.membre && (
        <section aria-labelledby="titre-courriels" className="mt-12 border-t-2 border-aura-navy pt-6">
          <h2 id="titre-courriels" className="text-lg font-semibold text-aura-navy">
            Courriels de L&rsquo;AURA
          </h2>
          <div className="mt-5">
            <FormulaireNotifications preferences={user.membre} />
          </div>
        </section>
      )}

      <section aria-labelledby="titre-mot-de-passe" className="mt-12 border-t-2 border-aura-navy pt-6">
        <h2 id="titre-mot-de-passe" className="text-lg font-semibold text-aura-navy">
          Mot de passe
        </h2>
        <div className="mt-5">
          <FormulaireMotDePasse />
        </div>
      </section>
    </div>
  );
}
