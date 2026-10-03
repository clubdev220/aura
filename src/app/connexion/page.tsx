import { cheminInterneSur } from "@/lib/redirection";
import { ConnexionForm } from "./connexion-form";

export default async function ConnexionPage(props: PageProps<"/connexion">) {
  const searchParams = await props.searchParams;
  const callbackUrl = cheminInterneSur(searchParams.callbackUrl);

  return (
    <div className="mx-auto flex max-w-md flex-col px-6 py-24">
      <h1 className="text-2xl font-bold text-aura-navy">Connexion membre</h1>
      <p className="mt-2 text-black/60">Accédez à l&rsquo;espace de gestion de L&rsquo;AURA.</p>
      <ConnexionForm callbackUrl={callbackUrl} />
    </div>
  );
}
