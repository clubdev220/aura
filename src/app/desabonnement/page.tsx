import type { Metadata } from "next";
import Link from "next/link";
import { TYPES_ANNONCE, verifierDesabonnement } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { desabonnerAction } from "./actions";

export const metadata: Metadata = { title: "Désabonnement", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function DesabonnementPage({ searchParams }: PageProps<"/desabonnement">) {
  const q = await searchParams;
  const m = typeof q.m === "string" ? q.m : "";
  const t = typeof q.t === "string" ? q.t : "";
  const s = typeof q.s === "string" ? q.s : "";
  const fait = q.fait === "1";
  const valide = /^[a-z0-9]{10,40}$/i.test(m) && verifierDesabonnement(m, t, s);
  const membre = valide ? await prisma.membre.findUnique({ where: { id: m }, select: { prenom: true } }) : null;

  return (
    <div className="mx-auto flex max-w-lg flex-col px-6 py-24">
      <h1 className="text-2xl font-bold text-aura-navy">Préférences de courriel</h1>
      {!valide || !membre ? (
        <p role="alert" className="mt-6 border-l-4 border-aura-red bg-aura-red/5 px-4 py-3 text-sm text-black/80">
          Ce lien de désabonnement est invalide. Vous pouvez gérer vos préférences depuis{" "}
          <Link href="/membres/compte" className="font-medium text-aura-navy underline">
            Mon compte
          </Link>
          .
        </p>
      ) : fait ? (
        <p role="status" className="mt-6 border-l-4 border-aura-green bg-aura-green/5 px-4 py-3 text-sm text-aura-green">
          C&rsquo;est noté, {membre.prenom} : vous ne recevrez plus {TYPES_ANNONCE[t as keyof typeof TYPES_ANNONCE].libelle} par courriel. Les
          courriels liés à votre compte et à vos cotisations continueront de vous parvenir.
        </p>
      ) : (
        <form action={desabonnerAction} className="mt-6 space-y-4">
          <input type="hidden" name="m" value={m} />
          <input type="hidden" name="t" value={t} />
          <input type="hidden" name="s" value={s} />
          <p className="text-black/70">
            {membre.prenom}, voulez-vous ne plus recevoir {TYPES_ANNONCE[t as keyof typeof TYPES_ANNONCE].libelle} de L&rsquo;AURA par courriel ?
          </p>
          <button type="submit" className="rounded-md bg-aura-navy px-4 py-2 font-semibold text-white hover:opacity-90">
            Confirmer le désabonnement
          </button>
          <p className="text-sm text-black/60">
            Vous pourrez vous réabonner à tout moment depuis{" "}
            <Link href="/membres/compte" className="text-aura-navy underline">
              Mon compte
            </Link>
            .
          </p>
        </form>
      )}
    </div>
  );
}
