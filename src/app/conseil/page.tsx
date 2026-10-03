import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { WeavePattern } from "@/components/weave-pattern";
import { conseilActif } from "@/lib/conseil";
import { DESCRIPTIONS_POSTE, LIBELLES_POSTE } from "@/lib/contenu";

export const metadata: Metadata = {
  title: "Notre conseil",
  description: "La structure de direction de L'AURA : conseil d'administration et bureau exécutif.",
};

export default async function ConseilPage() {
  await connection();
  const roles = await conseilActif();

  return (
    <div>
      <section className="relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Gouvernance</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">Notre conseil d&rsquo;administration</h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
            Une structure de direction qui allie leadership institutionnel, ancrage bilatéral Canada-Québec-Afrique et neutralité
            apolitique.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-20">
        {roles.length === 0 ? (
          <div className="border border-dashed border-black/20 py-16 text-center">
            <p className="font-display text-xl text-black/60">La composition du conseil sera publiée prochainement.</p>
          </div>
        ) : (
          <ul className="grid gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {roles.map((r) => (
              <li key={r.id} className="border-t-2 border-aura-navy py-6">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-aura-gold-dark">{LIBELLES_POSTE[r.poste]}</p>
                {/* Le nom n'est publié qu'avec l'accord du dirigeant (Charte de confidentialité, art. 3.1). */}
                {r.membre.conseilNomPublic ? (
                  <p className="font-display mt-2 text-xl font-bold text-aura-navy">
                    {r.membre.prenom} {r.membre.nom}
                  </p>
                ) : (
                  <p className="mt-2 text-sm italic text-black/50">Poste pourvu</p>
                )}
                {DESCRIPTIONS_POSTE[r.poste] && <p className="mt-2 text-sm text-black/60">{DESCRIPTIONS_POSTE[r.poste]}</p>}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-14 text-sm text-black/60">
          En savoir plus sur{" "}
          <Link href="/a-propos" className="text-aura-navy underline underline-offset-4 hover:text-aura-red">
            notre gouvernance
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
