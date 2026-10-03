import type { Metadata } from "next";
import Link from "next/link";
import { trouverJetonValide } from "@/lib/jetons";
import { FormulaireReinitialisation } from "./formulaire";

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  // Le jeton figure dans l'adresse : ne pas le transmettre aux sites liés.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function ReinitialiserPage(props: PageProps<"/connexion/reinitialiser">) {
  const searchParams = await props.searchParams;
  const jeton = typeof searchParams.jeton === "string" ? searchParams.jeton : "";
  const valide = await trouverJetonValide(jeton);
  const invitation = searchParams.invitation === "1";

  return (
    <div className="mx-auto flex max-w-md flex-col px-6 py-24">
      <h1 className="text-2xl font-bold text-aura-navy">{invitation ? "Bienvenue à L’AURA" : "Choisir un nouveau mot de passe"}</h1>
      {invitation && valide && (
        <p className="mt-2 text-black/70">Choisissez le mot de passe qui vous servira à vous connecter à l&rsquo;espace membres.</p>
      )}
      {valide ? (
        <>
          <p className="mt-2 text-black/60">Ce lien ne peut servir qu&rsquo;une seule fois.</p>
          <FormulaireReinitialisation jeton={jeton} />
        </>
      ) : (
        <div className="mt-6 border-l-4 border-aura-red bg-aura-red/5 px-4 py-3" role="alert">
          <p className="text-sm text-black/80">
            Ce lien de réinitialisation est invalide, expiré ou a déjà été utilisé.
          </p>
          <p className="mt-3 text-sm">
            <Link href="/connexion/mot-de-passe-oublie" className="font-medium text-aura-navy underline">
              Demander un nouveau lien
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
