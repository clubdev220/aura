import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, CalendarDays, MapPin, Ticket } from "lucide-react";
import { CorpsTexte } from "@/components/contenu/corps-texte";
import { creerJetonFormulaire } from "@/lib/anti-robot";
import { sessionMembre, visibilitesAutorisees } from "@/lib/autorisation";
import { formaterDate, formaterDateHeure, formaterHeure, versChampDate } from "@/lib/dates";
import { estTermine, formaterPrix, LIBELLES_TARIF, ouvertAuPublic, ouvertAuxMembres, prixSelonTarif } from "@/lib/evenements";
import { membreDeSession, placesPrises as compterPlacesPrises } from "@/lib/inscriptions";
import { prisma } from "@/lib/prisma";
import { FormulaireInscription } from "./formulaire-inscription";

function plageHoraire(e: { dateDebut: Date; dateFin: Date | null }): string {
  if (!e.dateFin) return formaterDateHeure(e.dateDebut);
  if (versChampDate(e.dateDebut) === versChampDate(e.dateFin)) {
    return `${formaterDate(e.dateDebut)}, ${formaterHeure(e.dateDebut)} – ${formaterHeure(e.dateFin)}`;
  }
  return `Du ${formaterDateHeure(e.dateDebut)} au ${formaterDateHeure(e.dateFin)}`;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const evenement = await prisma.evenement.findFirst({
    where: { id, visibilite: "PUBLIC" },
    select: { titre: true, description: true },
  });
  if (!evenement) return { title: "Événement" };
  return {
    title: evenement.titre,
    description: evenement.description.slice(0, 160),
  };
}

export default async function EvenementPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const maintenant = new Date();

  // Un membre connecté voit aussi les événements réservés aux membres et s'y inscrit avec son compte.
  const session = await sessionMembre();
  const evenement = await prisma.evenement.findFirst({
    where: { id, visibilite: { in: visibilitesAutorisees(session) } },
    include: { formules: { where: { actif: true }, orderBy: { ordre: "asc" } } },
  });
  if (!evenement) notFound();
  const mode = evenement.modeInscription;
  const membre = await membreDeSession(session);
  const avecCompte = membre !== null && ouvertAuxMembres(mode);
  const tarif = avecCompte ? membre.tarif : "PUBLIC";
  const reserveAuxMembres = mode === "MEMBRES" && !avecCompte;

  const passe = estTermine(evenement, maintenant);
  const enCours = !passe && evenement.dateDebut <= maintenant;
  const delaiDepasse = Boolean(evenement.dateLimiteInscription && evenement.dateLimiteInscription < maintenant);

  const placesPrises = await compterPlacesPrises(evenement.id);
  const placesRestantes = evenement.capacite ? Math.max(0, evenement.capacite - placesPrises) : null;
  const complet = placesRestantes !== null && placesRestantes <= 0;

  const inscriptionsOuvertes =
    mode !== "AUCUNE" &&
    (avecCompte || ouvertAuPublic(mode)) &&
    !passe &&
    !delaiDepasse &&
    !complet &&
    evenement.formules.length > 0;
  const tarifMembreDifferent = ouvertAuxMembres(mode) && evenement.formules.some((f) => f.prixMembre !== null);

  // Les formules gratuites (enfants) ne doivent pas afficher « Entrée gratuite » pour tout l’événement.
  const prixPayants = evenement.formules.map((f) => prixSelonTarif(f, tarif)).filter((prix) => prix > 0);
  const prixMin =
    prixPayants.length > 0 ? Math.min(...prixPayants) : evenement.formules.length > 0 ? 0 : null;
  const jetonFormulaire = creerJetonFormulaire();
  // L'affiche officielle reste en haut de la liste ; la page de l'événement montre la photo d'ambiance.
  const visuel = evenement.imageCarte ?? evenement.image;

  return (
    <div className="bg-white">
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 pb-10 pt-6 sm:pb-14">
          <Link href="/evenements" className="text-sm text-aura-ink/55 underline-offset-4 hover:text-aura-maple hover:underline">
            ← Tous les événements
          </Link>

          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {passe ? (
                  <span className="rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-aura-ink/55">
                    Événement passé
                  </span>
                ) : enCours ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-aura-forest px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden />
                    En cours
                  </span>
                ) : (
                  <span className="rounded-full bg-aura-honey px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-aura-ink">
                    À venir
                  </span>
                )}
                {prixMin !== null && (
                  <span className="rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-aura-ink/60">
                    {prixMin === 0 ? "Entrée gratuite" : `À partir de ${formaterPrix(prixMin)}`}
                  </span>
                )}
              </div>

              <h1 className="font-display mt-4 max-w-3xl text-3xl font-bold leading-[1.05] text-aura-ink sm:text-4xl lg:text-5xl">
                {evenement.titre}
              </h1>

              <dl className="mt-5 space-y-2.5 text-sm sm:text-base">
                <div className="flex items-start gap-3">
                  <CalendarDays size={19} className="mt-0.5 shrink-0 text-aura-maple" aria-hidden />
                  <dd className="text-aura-ink/75">{plageHoraire(evenement)}</dd>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin size={19} className="mt-0.5 shrink-0 text-aura-maple" aria-hidden />
                  <dd className="text-aura-ink/75">{evenement.lieu ?? "Lieu à confirmer"}</dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                {inscriptionsOuvertes ? (
                  <a
                    href="#inscription"
                    className="inline-flex items-center gap-2 rounded-full bg-aura-maple px-6 py-3 text-sm font-semibold text-white transition hover:bg-aura-maple-dark focus:outline-none focus:ring-2 focus:ring-aura-maple focus:ring-offset-2"
                  >
                    <Ticket size={17} aria-hidden />
                    Réserver ma place
                    <ArrowRight size={16} aria-hidden />
                  </a>
                ) : (
                  <span className="rounded-full bg-neutral-100 px-5 py-2.5 text-sm text-aura-ink/60">
                    {complet
                      ? "Complet"
                      : passe
                        ? "Événement terminé"
                        : reserveAuxMembres
                          ? "Réservé aux membres"
                          : "Inscriptions fermées"}
                  </span>
                )}
                <a
                  href="#informations"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-aura-ink/65 underline-offset-4 transition hover:text-aura-maple hover:underline"
                >
                  Informations pratiques
                  <ArrowRight size={15} aria-hidden />
                </a>
              </div>

              {mode !== "AUCUNE" && evenement.formules.length > 0 && (
                <p className="mt-4 text-sm italic text-aura-ink/45">
                  {tarif === "CONSEIL"
                    ? "Membre du conseil : votre inscription est gratuite et votre billet envoyé aussitôt."
                    : "Paiement par virement Interac · billet avec code QR envoyé après confirmation."}
                </p>
              )}
            </div>

            {visuel ? (
              <div className="mx-auto w-full max-w-[260px] sm:max-w-[300px]">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100">
                  <Image
                    src={visuel}
                    alt={`Photo de ${evenement.titre}`}
                    fill
                    priority
                    sizes="(min-width: 1024px) 300px, 90vw"
                    className="object-cover"
                  />
                </div>
              </div>
            ) : (
              <div className="mx-auto hidden w-full max-w-sm rounded-2xl bg-neutral-50 p-8 text-center lg:block">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-aura-ink/45">Rendez-vous</p>
                <p className="font-display mt-4 text-6xl font-bold leading-none text-aura-maple">
                  {evenement.dateDebut.toLocaleDateString("fr-CA", { timeZone: "America/Toronto", day: "numeric" })}
                </p>
                <p className="mt-2 text-sm uppercase tracking-[0.2em] text-aura-ink/55">
                  {evenement.dateDebut.toLocaleDateString("fr-CA", { timeZone: "America/Toronto", month: "long", year: "numeric" })}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12 sm:py-14">
        <div className="grid gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          <div>
            <h2 className="font-display text-2xl font-bold text-aura-ink sm:text-3xl">Le programme</h2>
            <CorpsTexte texte={evenement.description} className="mt-4 text-aura-ink/75" />
          </div>

          <aside id="informations" className="h-fit scroll-mt-24 rounded-2xl bg-neutral-50 p-6 sm:p-7">
            <h2 className="font-display text-xl font-bold text-aura-ink">Informations pratiques</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-aura-maple">Date et heure</dt>
                <dd className="mt-1 text-aura-ink/75">{plageHoraire(evenement)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-aura-maple">Lieu</dt>
                <dd className="mt-1 text-aura-ink/75">{evenement.lieu ?? "À confirmer"}</dd>
              </div>
              {evenement.formules.length > 0 && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-aura-maple">Tarifs</dt>
                  <dd className="mt-1">
                    <ul className="space-y-1 text-aura-ink/75">
                      {evenement.formules.map((f) => (
                        <li key={f.id} className="flex justify-between gap-4">
                          <span>
                            {f.libelle}
                            {f.placesParFormule > 1 ? ` (${f.placesParFormule} pers.)` : ""}
                          </span>
                          <span className="shrink-0 text-right font-semibold text-aura-ink">
                            {mode === "MEMBRES" ? formaterPrix(prixSelonTarif(f, "MEMBRE")) : formaterPrix(f.prix)}
                            {tarifMembreDifferent && mode !== "MEMBRES" && f.prixMembre !== null && (
                              <span className="block text-xs font-normal text-aura-ink/55">
                                Membres : {formaterPrix(f.prixMembre)}
                              </span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {ouvertAuxMembres(mode) && (
                      <p className="mt-2 text-xs text-aura-ink/55">Gratuit pour les membres du conseil d&rsquo;administration.</p>
                    )}
                  </dd>
                </div>
              )}
              {evenement.dateLimiteInscription && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-aura-maple">Inscriptions</dt>
                  <dd className="mt-1 text-aura-ink/75">
                    Jusqu&rsquo;au {formaterDateHeure(evenement.dateLimiteInscription)}
                  </dd>
                </div>
              )}
              {evenement.capacite && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-aura-maple">Places</dt>
                  <dd className="mt-1 text-aura-ink/75">
                    {complet ? "Complet" : `${placesRestantes} place(s) restante(s) sur ${evenement.capacite}`}
                  </dd>
                </div>
              )}
            </dl>
          </aside>
        </div>

        {mode !== "AUCUNE" && evenement.formules.length > 0 && (
        <section id="inscription" className="mt-14 scroll-mt-24">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-aura-maple">Inscription en ligne</p>
            <h2 className="font-display mt-1.5 text-2xl font-bold leading-tight text-aura-ink sm:text-3xl">
              Réservez votre place
            </h2>
            <p className="mt-3 text-aura-ink/65">
              Remplissez le formulaire ci-dessous : vous recevrez une confirmation par courriel avec le récapitulatif de
              votre réservation.
            </p>

            <div className="mt-6">
              {inscriptionsOuvertes ? (
                <FormulaireInscription
                  evenementId={evenement.id}
                  jetonFormulaire={jetonFormulaire}
                  formules={evenement.formules.map((f) => ({
                    id: f.id,
                    libelle: f.libelle,
                    prix: prixSelonTarif(f, tarif),
                    placesParFormule: f.placesParFormule,
                  }))}
                  membre={
                    avecCompte
                      ? {
                          prenom: membre.prenom,
                          nom: membre.nom,
                          courriel: membre.courriel,
                          telephone: membre.telephone ?? "",
                          tarif: LIBELLES_TARIF[tarif],
                          gratuit: tarif === "CONSEIL",
                        }
                      : null
                  }
                />
              ) : (
                <div className="rounded-2xl bg-neutral-50 px-6 py-8 text-center">
                  <p className="font-display text-xl font-bold text-aura-ink">
                    {complet
                      ? "L’événement est complet"
                      : passe
                        ? "Cet événement est terminé"
                        : delaiDepasse
                          ? "La date limite d’inscription est dépassée"
                          : reserveAuxMembres
                            ? "Inscriptions réservées aux membres"
                            : "Les inscriptions ne sont pas ouvertes"}
                  </p>
                  {reserveAuxMembres && !passe && (
                    <p className="mt-4">
                      <Link
                        href={`/connexion?callbackUrl=${encodeURIComponent(`/evenements/${evenement.id}`)}`}
                        className="inline-flex items-center gap-2 rounded-full bg-aura-maple px-5 py-2.5 text-sm font-semibold text-white hover:bg-aura-maple-dark"
                      >
                        Me connecter pour m&rsquo;inscrire
                      </Link>
                    </p>
                  )}
                  <p className="mt-2 text-sm text-aura-ink/65">
                    Pour toute question, écrivez-nous à{" "}
                    <a href="mailto:contact@laura-ca.com" className="font-semibold text-aura-maple underline">
                      contact@laura-ca.com
                    </a>
                    .
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
        )}
      </section>
    </div>
  );
}
