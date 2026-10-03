import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CarteEvenement } from "@/components/contenu/carte-evenement";
import { WeavePattern } from "@/components/weave-pattern";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Événements",
  description: "Les activités, rencontres et événements organisés par L'AURA.",
};

export default async function EvenementsPage() {
  await connection();
  const maintenant = new Date();

  const [aVenir, passes] = await Promise.all([
    prisma.evenement.findMany({
      where: { visibilite: "PUBLIC", OR: [{ dateFin: { gte: maintenant } }, { dateFin: null, dateDebut: { gte: maintenant } }] },
      orderBy: { dateDebut: "asc" },
    }),
    prisma.evenement.findMany({
      where: { visibilite: "PUBLIC", OR: [{ dateFin: { lt: maintenant } }, { dateFin: null, dateDebut: { lt: maintenant } }] },
      orderBy: { dateDebut: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div>
      <section className="relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Agenda</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">Événements</h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
            Sommets, forums, galas et rencontres : les rendez-vous qui font vivre le{" "}
            <Link href="/plan-action" className="text-white underline decoration-aura-gold underline-offset-4">
              plan d&rsquo;action
            </Link>{" "}
            de L&rsquo;AURA.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20">
        <h2 className="font-display text-2xl font-bold text-aura-navy">À venir</h2>
        <div className="mt-8">
          {aVenir.length === 0 ? (
            <div className="border border-dashed border-black/20 py-16 text-center">
              <p className="font-display text-xl text-black/60">Aucun événement à venir pour le moment.</p>
              <p className="mt-2 text-sm text-black/60">Revenez bientôt ou suivez nos actualités.</p>
            </div>
          ) : (
            aVenir.map((e) => <CarteEvenement key={e.id} evenement={e} />)
          )}
        </div>
      </section>

      {passes.length > 0 && (
        <section className="bg-black/[.03] py-20">
          <div className="mx-auto max-w-4xl px-6">
            <h2 className="font-display text-2xl font-bold text-aura-navy">Événements passés</h2>
            <div className="mt-8">
              {passes.map((e) => (
                <CarteEvenement key={e.id} evenement={e} passe />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
