import { connection } from "next/server";
import { Check, FileText } from "lucide-react";
import { WeavePattern } from "@/components/weave-pattern";
import { CATEGORIES_COTISATION, DOCUMENTS_ADHESION, ENGAGEMENTS, NUMERO_ENTREPRISE, ORDRE_CATEGORIES } from "@/lib/adhesion";
import { creerJetonFormulaire } from "@/lib/anti-robot";
import { metadataPage } from "@/lib/seo";
import { FormulaireAdhesion } from "./formulaire-adhesion";

export const metadata = metadataPage({
  titre: "Devenir membre",
  description:
    "Rejoignez L'AURA : adhésion annuelle (Étudiant ou Individuel 50 $, Entrepreneur ou Professionnel 150 $, Partenaire ou Institution), avantages et demande en ligne.",
  chemin: "/devenir-membre",
});

export default async function DevenirMembrePage() {
  // Rendu à la demande : l'horodatage signé du formulaire doit dater de l'affichage.
  await connection();
  const jetonFormulaire = creerJetonFormulaire();

  return (
    <div>
      <section className="relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Adhésion</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">Devenir membre de L&rsquo;AURA</h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
            L&rsquo;adhésion annuelle est un acte d&rsquo;engagement citoyen et professionnel au service du codéveloppement et du pont
            Canada-Québec-Afrique, dans un cadre strictement apolitique.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">Cotisation annuelle</p>
        <h2 className="font-display mt-3 text-3xl font-bold text-aura-navy">Trois catégories, une même communauté</h2>
        <p className="mt-4 max-w-3xl text-black/60">
          La cotisation est exigible chaque année civile : au 1<sup>er</sup> janvier, ou à la date anniversaire pour les nouveaux membres.
          Elle garantit l&rsquo;indépendance de l&rsquo;organisation et la pérennité de ses programmes.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {ORDRE_CATEGORIES.map((c) => {
            const info = CATEGORIES_COTISATION[c];
            return (
              <article key={c} className="flex flex-col border-t-4 border-aura-navy bg-white p-6 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
                <h3 className="font-semibold text-aura-navy">{info.libelle}</h3>
                <p className="font-display mt-3 text-4xl font-bold text-aura-navy">{info.montantTexte}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-black/50">par année{info.precision ? ` · ${info.precision}` : ""}</p>
                <p className="mt-4 text-sm text-black/60">{info.profil}</p>
                <ul className="mt-5 space-y-2 border-t border-black/10 pt-5 text-sm text-black/70">
                  {info.avantages.map((a) => (
                    <li key={a} className="flex gap-2">
                      <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-aura-green" />
                      {a}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-black/10 bg-black/[.02]">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">Le cadre obligatoire</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-aura-navy">La charte d&rsquo;adhésion</h2>
            <p className="mt-4 text-black/60">
              Tout membre s&rsquo;engage à respecter ces principes. Un manquement avéré entraîne la suspension des avantages, suivie
              d&rsquo;un examen par le conseil d&rsquo;administration.
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              {Object.values(DOCUMENTS_ADHESION).map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-semibold text-aura-navy underline">
                    <FileText size={16} aria-hidden />
                    {d.titre} (PDF)
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <ol>
            {ENGAGEMENTS.map((e, i) => (
              <li key={e.titre} className="flex gap-6 border-t border-black/10 py-6 first:pt-0">
                <span className="font-display shrink-0 text-3xl font-bold text-black/25">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-semibold text-aura-navy">{e.titre}</h3>
                  <p className="mt-1 text-sm text-black/60">{e.texte}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="formulaire" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">Demande en ligne</p>
        <h2 className="font-display mt-3 text-3xl font-bold text-aura-navy">Formulaire d&rsquo;adhésion</h2>
        <p className="mt-4 text-black/60">
          Votre demande est étudiée par le conseil d&rsquo;administration. Une fois acceptée, vous recevrez un lien pour activer votre
          accès à l&rsquo;espace membres.
        </p>
        <div className="mt-10">
          <FormulaireAdhesion jetonFormulaire={jetonFormulaire} />
        </div>
        <p className="mt-10 text-xs text-black/50">
          L&rsquo;AURA — organisation à but non lucratif enregistrée sous la Loi canadienne sur les organisations à but non lucratif,
          n° d&rsquo;entreprise {NUMERO_ENTREPRISE}.
        </p>
      </section>
    </div>
  );
}
