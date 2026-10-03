import type { Metadata } from "next";
import Link from "next/link";
import { FormulaireMotDePasseOublie } from "./formulaire";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function MotDePasseOubliePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col px-6 py-24">
      <h1 className="text-2xl font-bold text-aura-navy">Mot de passe oublié</h1>
      <p className="mt-2 text-black/60">
        Indiquez le courriel de votre compte membre. Si un compte y est associé, vous recevrez un lien pour choisir
        un nouveau mot de passe.
      </p>
      <FormulaireMotDePasseOublie />
      <p className="mt-6 text-sm">
        <Link href="/connexion" className="font-medium text-aura-navy underline">
          Retour à la connexion
        </Link>
      </p>
    </div>
  );
}
