import Link from "next/link";
import { cheminInterneSur } from "@/lib/redirection";
import { ConnexionForm } from "./connexion-form";

export default async function ConnexionPage(props: PageProps<"/connexion">) {
  const searchParams = await props.searchParams;
  const callbackUrl = cheminInterneSur(searchParams.callbackUrl);

  return (
    <div className="mx-auto flex max-w-md flex-col px-6 py-24">
      <h1 className="text-2xl font-bold text-aura-navy">Connexion membre</h1>
      <p className="mt-2 text-black/60">Accédez à l&rsquo;espace de gestion de L&rsquo;AURA.</p>
      {searchParams.reinitialise === "1" && (
        <p role="status" className="mt-6 border-l-4 border-aura-green bg-aura-green/5 px-3 py-2 text-sm text-aura-green">
          Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.
        </p>
      )}
      <ConnexionForm callbackUrl={callbackUrl} />
      <p className="mt-4 text-sm">
        <Link href="/connexion/mot-de-passe-oublie" className="font-medium text-aura-navy underline">
          Mot de passe oublié ?
        </Link>
      </p>
      <p className="mt-8 border-t border-black/10 pt-6 text-sm text-black/60">
        Pas encore membre ?{" "}
        <Link href="/devenir-membre" className="font-medium text-aura-navy underline">
          Faire une demande d&rsquo;adhésion
        </Link>
      </p>
    </div>
  );
}
