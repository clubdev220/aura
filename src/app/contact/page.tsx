import { connection } from "next/server";
import { WeavePattern } from "@/components/weave-pattern";
import { creerJetonFormulaire } from "@/lib/anti-robot";
import { FormulaireContact } from "./formulaire-contact";

export default async function ContactPage() {
  // Rendu à la demande : l'horodatage signé du formulaire doit dater de l'affichage.
  await connection();
  const jetonFormulaire = creerJetonFormulaire();

  return (
    <div>
      <section className="relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Contact</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">Parlons codéveloppement</h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
            Une question, un projet de partenariat, une demande de collaboration ? L&rsquo;équipe de
            L&rsquo;AURA vous répond.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-24">
        <div className="grid gap-x-10 sm:grid-cols-3">
          <div className="border-t-2 border-aura-navy pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-black/60">Courriel</p>
            <p className="mt-2 font-medium text-aura-navy">info@laura-codeveloppement.org</p>
          </div>
          <div className="border-t-2 border-aura-navy pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-black/60">Siège social</p>
            <p className="mt-2 font-medium text-aura-navy">Québec, Canada</p>
          </div>
          <div className="border-t-2 border-aura-navy pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-black/60">Disponibilité</p>
            <p className="mt-2 font-medium text-aura-navy">Réponse sous quelques jours ouvrables</p>
          </div>
        </div>

        <div className="mt-16 border border-black/10 p-6 sm:p-10">
          <h2 className="font-display text-2xl font-bold text-aura-navy">Écrivez-nous</h2>
          <p className="mt-2 text-sm text-black/60">
            Tous les champs sont obligatoires. Vous pouvez aussi nous écrire directement à{" "}
            <a href="mailto:info@laura-codeveloppement.org" className="font-semibold text-aura-navy underline">
              info@laura-codeveloppement.org
            </a>
            .
          </p>
          <div className="mt-8">
            <FormulaireContact jetonFormulaire={jetonFormulaire} />
          </div>
        </div>
      </section>
    </div>
  );
}
