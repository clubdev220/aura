import Link from "next/link";
import { notFound } from "next/navigation";
import { AccesRefuse, LienRetour, Pastille } from "@/components/admin/ui";
import { CATEGORIES_COTISATION, LIBELLES_STATUT_DEMANDE } from "@/lib/adhesion";
import { sessionAvec } from "@/lib/autorisation";
import { formaterDateHeure } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { DecisionDemande } from "../formulaires";

function Ligne({ libelle, children }: { libelle: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-black/5 py-3 sm:grid-cols-[14rem_1fr]">
      <dt className="text-sm text-black/60">{libelle}</dt>
      <dd className="text-sm text-aura-navy">{children}</dd>
    </div>
  );
}

export default async function DemandeAdhesionPage({ params }: PageProps<"/membres/administration/adhesions/[id]">) {
  if (!(await sessionAvec("adhesions.valider"))) return <AccesRefuse />;
  const { id } = await params;
  const d = await prisma.demandeAdhesion.findUnique({
    where: { id },
    include: { traiteePar: { select: { email: true, membre: { select: { prenom: true, nom: true } } } } },
  });
  if (!d) notFound();
  const categorie = CATEGORIES_COTISATION[d.categorieCotisation];
  const traitePar = d.traiteePar?.membre ? `${d.traiteePar.membre.prenom} ${d.traiteePar.membre.nom}` : d.traiteePar?.email;

  return (
    <div>
      <LienRetour href="/membres/administration/adhesions" libelle="Demandes d'adhésion" />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-aura-navy">
          {d.prenom} {d.nom}
        </h1>
        <Pastille couleur={d.statut === "EN_ATTENTE" ? "or" : d.statut === "ACCEPTEE" ? "vert" : "rouge"}>{LIBELLES_STATUT_DEMANDE[d.statut]}</Pastille>
      </div>

      {d.compteExistant && d.statut === "EN_ATTENTE" && (
        <p role="alert" className="mt-4 border-l-4 border-aura-red bg-aura-red/5 px-4 py-3 text-sm text-black/80">
          Un compte membre existait déjà avec ce courriel au moment de la demande : il s&rsquo;agit peut-être d&rsquo;un doublon ou d&rsquo;un
          renouvellement.
        </p>
      )}

      <section className="mt-6 rounded-lg border border-black/10 px-5 py-2">
        <h2 className="py-3 font-semibold text-aura-navy">Candidature</h2>
        <dl>
          <Ligne libelle="Courriel">
            <a href={`mailto:${d.courriel}`} className="underline">
              {d.courriel}
            </a>
          </Ligne>
          <Ligne libelle="Téléphone">{d.telephone ?? "—"}</Ligne>
          <Ligne libelle="Ville, pays">
            {d.ville}, {d.pays}
          </Ligne>
          <Ligne libelle="Catégorie de cotisation">
            {categorie.libelle} — {categorie.montantTexte} par année{categorie.precision ? ` (${categorie.precision})` : ""}
          </Ligne>
          <Ligne libelle="Entreprise, profession ou organisation">{d.organisation ?? "—"}</Ligne>
          <Ligne libelle="Motivation">
            <span className="whitespace-pre-line">{d.motivation}</span>
          </Ligne>
          <Ligne libelle="Reçue le">{formaterDateHeure(d.createdAt)}</Ligne>
        </dl>
      </section>

      <section className="mt-6 rounded-lg border border-black/10 px-5 py-2">
        <h2 className="py-3 font-semibold text-aura-navy">Preuve d&rsquo;engagement</h2>
        <dl>
          <Ligne libelle="Signature électronique">« {d.signatureNom} »</Ligne>
          <Ligne libelle="Convention acceptée">{d.versionConvention}</Ligne>
          <Ligne libelle="Charte acceptée">{d.versionCharte}</Ligne>
          <Ligne libelle="Consentement (renseignements personnels)">{d.consentementDonnees ? "Donné" : "Non donné"}</Ligne>
          <Ligne libelle="Adresse IP">{d.ip ?? "—"}</Ligne>
        </dl>
      </section>

      <div className="mt-8">
        <DecisionDemande id={d.id} nom={`${d.prenom} ${d.nom}`} enAttente={d.statut === "EN_ATTENTE"} />
      </div>
      {d.statut !== "EN_ATTENTE" && (
        <section className="mt-6 rounded-lg border border-black/10 px-5 py-2">
          <h2 className="py-3 font-semibold text-aura-navy">Décision</h2>
          <dl>
            <Ligne libelle="Décision">{LIBELLES_STATUT_DEMANDE[d.statut]}</Ligne>
            <Ligne libelle="Le">{d.traiteeLe ? formaterDateHeure(d.traiteeLe) : "—"}</Ligne>
            <Ligne libelle="Par">{traitePar ?? "Compte supprimé"}</Ligne>
            {d.motifRefus && (
              <Ligne libelle="Motif du refus">
                <span className="whitespace-pre-line">{d.motifRefus}</span>
              </Ligne>
            )}
            {d.membreId && (
              <Ligne libelle="Fiche membre">
                <Link href={`/membres/administration/membres/${d.membreId}`} className="underline">
                  Ouvrir la fiche
                </Link>
              </Ligne>
            )}
          </dl>
        </section>
      )}
    </div>
  );
}
