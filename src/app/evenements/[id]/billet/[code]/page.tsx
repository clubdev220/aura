import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarDays, CheckCircle2, Clock, MapPin, ShieldCheck, Ticket, XCircle } from "lucide-react";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { sessionAvec } from "@/lib/autorisation";
import { genererQrDataUrl, LIBELLES_STATUT_BILLET, urlBillet } from "@/lib/billets";
import { formaterDateHeure, formaterHeure, versChampDate } from "@/lib/dates";
import { formaterMontant } from "@/lib/evenements";
import { prisma } from "@/lib/prisma";
import { validerBilletAction } from "./actions";

export const metadata: Metadata = {
  title: "Mon billet",
  robots: { index: false, follow: false },
};

function plageHoraire(e: { dateDebut: Date; dateFin: Date | null }): string {
  if (!e.dateFin) return formaterDateHeure(e.dateDebut);
  if (versChampDate(e.dateDebut) === versChampDate(e.dateFin)) {
    return `${formaterDateHeure(e.dateDebut)} – ${formaterHeure(e.dateFin)}`;
  }
  return `Du ${formaterDateHeure(e.dateDebut)} au ${formaterDateHeure(e.dateFin)}`;
}

const TONS = {
  EN_ATTENTE: "border-aura-honey/50 bg-aura-honey/15 text-aura-ink",
  PAYEE: "border-aura-forest/30 bg-aura-forest/10 text-aura-forest-dark",
  ANNULEE: "border-aura-red/30 bg-aura-red/10 text-aura-maple-dark",
} as const;

export default async function BilletPage({ params }: { params: Promise<{ id: string; code: string }> }) {
  await connection();
  const { id, code } = await params;

  const inscription = await prisma.inscriptionPubliqueEvenement.findFirst({
    where: { evenementId: id, code },
    include: {
      evenement: true,
      lignes: { include: { formule: { select: { libelle: true } } } },
    },
  });
  if (!inscription) notFound();

  const e = inscription.evenement;
  const paye = inscription.statut === "PAYEE";
  const annule = inscription.statut === "ANNULEE";
  const dejaUtilise = Boolean(inscription.utiliseeLe);
  const qr = paye ? await genererQrDataUrl(urlBillet(e.id, inscription.code)) : null;
  const session = await sessionAvec("evenements.accueil");

  return (
    <div className="paper-grain bg-[#fbf6ec] px-5 py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href={`/evenements/${e.id}`} className="text-sm font-medium text-aura-ink/60 underline-offset-4 hover:text-aura-maple hover:underline">
            ← Retour à l&rsquo;événement
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-aura-ink/45">
            <ShieldCheck size={14} aria-hidden />
            Page personnelle, non indexée
          </span>
        </div>

        <article className="overflow-hidden rounded-[1.75rem] border border-aura-ink/10 bg-white shadow-[0_40px_90px_-55px_rgba(47,42,35,0.6)]">
          <header className="relative bg-aura-ink px-6 py-7 text-white sm:px-9">
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-aura-honey" />
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-aura-honey">
              <Ticket size={14} aria-hidden />
              Billet d&rsquo;entrée
            </p>
            <h1 className="font-display mt-3 text-3xl font-bold leading-tight sm:text-4xl">{e.titre}</h1>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75">
              <span className="inline-flex items-center gap-2">
                <CalendarDays size={15} className="text-aura-honey" aria-hidden />
                {plageHoraire(e)}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin size={15} className="text-aura-honey" aria-hidden />
                {e.lieu ?? "Lieu à confirmer"}
              </span>
            </div>
          </header>

          <div className="grid gap-8 px-6 py-7 sm:grid-cols-[1fr_auto] sm:px-9 sm:py-9">
            <div className="min-w-0">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${TONS[inscription.statut]}`}
              >
                {paye ? <CheckCircle2 size={13} aria-hidden /> : annule ? <XCircle size={13} aria-hidden /> : <Clock size={13} aria-hidden />}
                {LIBELLES_STATUT_BILLET[inscription.statut]}
              </span>

              <dl className="mt-6 space-y-4 text-sm">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-aura-ink/45">Participant</dt>
                  <dd className="mt-0.5 font-display text-xl font-bold text-aura-ink">
                    {inscription.prenom} {inscription.nom}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-aura-ink/45">Réservation</dt>
                  <dd className="mt-1 space-y-0.5 text-aura-ink/75">
                    {inscription.lignes.map((l) => (
                      <p key={l.id}>
                        {l.quantite} × {l.formule.libelle} ({l.personnes} pers.)
                      </p>
                    ))}
                    {inscription.placesHorsFormule > 0 && <p>Participation membre ({inscription.placesHorsFormule} pers.)</p>}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-aura-ink/45">Montant</dt>
                  <dd className="mt-0.5 text-aura-ink/75">
                    {formaterMontant(inscription.montantTotal)}
                    {paye && inscription.payeeLe ? ` · payé le ${formaterDateHeure(inscription.payeeLe)}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-aura-ink/45">Code du billet</dt>
                  <dd className="mt-0.5 font-mono text-lg font-bold tracking-[0.14em] text-aura-ink">{inscription.code}</dd>
                </div>
              </dl>

              {!paye && !annule && (
                <div className="mt-6 rounded-xl border-l-4 border-aura-honey bg-aura-honey/10 px-4 py-3 text-sm leading-relaxed text-aura-ink/80">
                  <p className="font-semibold text-aura-ink">Paiement en attente</p>
                  <p className="mt-1">
                    Votre place est réservée. Dès que le virement Interac est confirmé par L&rsquo;AURA, votre code QR
                    apparaît ici et vous recevez un courriel. Le code <strong>{inscription.code}</strong> doit figurer dans
                    le message du virement.
                  </p>
                </div>
              )}

              {annule && (
                <div className="mt-6 rounded-xl border-l-4 border-aura-red/50 bg-aura-red/5 px-4 py-3 text-sm leading-relaxed text-aura-ink/80">
                  <p className="font-semibold text-aura-ink">Inscription annulée</p>
                  <p className="mt-1">Ce billet n&rsquo;est plus valable. Écrivez à contact@laura-ca.com pour toute question.</p>
                </div>
              )}

              {dejaUtilise && inscription.utiliseeLe && (
                <div className="mt-6 rounded-xl border-l-4 border-aura-forest bg-aura-forest/10 px-4 py-3 text-sm leading-relaxed text-aura-ink/80">
                  <p className="font-semibold text-aura-forest-dark">Billet déjà scanné</p>
                  <p className="mt-1">Entrée validée le {formaterDateHeure(inscription.utiliseeLe)}.</p>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center justify-center border-t border-dashed border-aura-ink/20 pt-8 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
              {qr ? (
                <>
                  <div className={`rounded-2xl border border-aura-ink/10 bg-white p-3 ${dejaUtilise ? "opacity-35" : ""}`}>
                    <Image src={qr} alt={`Code QR du billet ${inscription.code}`} width={220} height={220} unoptimized className="h-auto w-[220px]" />
                  </div>
                  <p className="mt-3 max-w-[220px] text-center text-xs leading-relaxed text-aura-ink/55">
                    {dejaUtilise ? "Ce billet a déjà été utilisé." : "À présenter à l’entrée. Un seul scan par billet."}
                  </p>
                  {!dejaUtilise && (
                    <a
                      href={`/evenements/${e.id}/billet/${encodeURIComponent(inscription.code)}/pdf`}
                      className="mt-3 inline-flex items-center gap-2 rounded-full bg-aura-ink px-4 py-2 text-xs font-semibold text-white hover:opacity-90 print:hidden"
                    >
                      Télécharger le billet (PDF)
                    </a>
                  )}
                </>
              ) : (
                <div className="flex h-[220px] w-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-aura-ink/20 bg-aura-paper/40 px-5 text-center">
                  <Clock size={30} className="text-aura-ink/30" aria-hidden />
                  <p className="mt-3 text-sm font-semibold text-aura-ink/65">Code QR disponible après paiement</p>
                </div>
              )}

              {session && paye && !dejaUtilise && (
                <div className="mt-5 w-full max-w-[220px] print:hidden">
                  <FormulaireAction
                    action={validerBilletAction}
                    libelleBouton="Valider l’entrée"
                    libelleEnCours="Validation…"
                    confirmation={`Valider l'entrée de ${inscription.prenom} ${inscription.nom} ? Le billet ne pourra plus être scanné.`}
                    className="text-center"
                  >
                    <input type="hidden" name="inscriptionId" value={inscription.id} />
                  </FormulaireAction>
                </div>
              )}
            </div>
          </div>

          <footer className="border-t border-aura-ink/10 bg-aura-paper/40 px-6 py-4 text-center text-xs leading-relaxed text-aura-ink/55 sm:px-9">
            Billet personnel et non transférable. En cas de difficulté, présentez ce code à l&rsquo;accueil ou écrivez à{" "}
            <a href="mailto:contact@laura-ca.com" className="font-semibold text-aura-maple underline">
              contact@laura-ca.com
            </a>
            .
          </footer>
        </article>
      </div>
    </div>
  );
}
