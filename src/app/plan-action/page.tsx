import { metadataPage } from "@/lib/seo";
import { PhotoHero } from "@/components/photo-hero";

export const metadata = metadataPage({
  titre: "Plan d'action 2026-2030",
  description:
    "Le plan d'action stratégique 2026-2030 de L'AURA : cinq années pour bâtir des ponts économiques, culturels et académiques entre le Canada et l'Afrique.",
  chemin: "/plan-action",
});

const annees = [
  {
    numero: "01",
    titre: "Implantation, lancement officiel et institutionnalisation",
    items: [
      "Sommet Binational du Codéveloppement Canado-Africain (SBCCA) à Montréal",
      "Prix d'Excellence du Premier Ministre (duos de créateurs/entrepreneurs Canada-Afrique)",
      "Prix d'Excellence Diplomatique L'AURA — Bâtisseurs de Ponts",
      "Ancrage régional : partenariat avec Miss Saguenay-Lac-Saint-Jean",
    ],
  },
  {
    numero: "02",
    titre: "Éloquence, dialogue interculturel et diplomatie de la parole",
    items: [
      "Concours d'Art Oratoire (Canada - Afrique Francophone)",
      "Réseau des Professeurs et Chercheurs Immigrants",
      "Forums de Formation des Créateurs (masterclasses PI et export culturel)",
    ],
  },
  {
    numero: "03",
    titre: "Commerce bilatéral, import-export et foires commerciales",
    items: [
      "Carrefour d'Import-Export L'AURA",
      "Missions d'Affaires Croisées",
      "Incubateur Étudiant et Jeunes Talents",
    ],
  },
  {
    numero: "04",
    titre: "Diplomatie opérationnelle et expansion des activités en Afrique",
    items: [
      "Renforcement des Antennes Internationales en Afrique",
      "Chaires de Coopération Académique",
      "Mobilité et Intégration des talents académiques/professionnels",
    ],
  },
  {
    numero: "05",
    titre: "Bilan quinquennal, célébration et pérennisation",
    items: [
      "Bilan d'Impact Quinquennal",
      "Grand Gala du 5e Anniversaire",
      "Pérennisation des passerelles académiques et économiques",
    ],
  },
];

export default function PlanActionPage() {
  return (
    <div>
      <PhotoHero
        src="/images/collaboration-reunion.webp"
        alt="Professionnels divers collaborant en réunion"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">
          Horizon 2026-2030
        </p>
        <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">
          Plan d&rsquo;action stratégique
        </h1>
        <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
          Le lancement s&rsquo;appuie sur la politique internationale du Québec et la stratégie
          extérieure du Canada. L&rsquo;AURA collabore avec les institutions d&rsquo;État, garantissant la
          présence des plus hautes instances gouvernementales.
        </p>
      </PhotoHero>

      <section className="mx-auto max-w-4xl px-6 py-24">
        <div className="space-y-16">
          {annees.map((annee) => (
            <div key={annee.numero} className="grid gap-6 border-t border-black/10 pt-12 first:border-0 first:pt-0 sm:grid-cols-[6rem_1fr]">
              <span aria-hidden className="font-display text-6xl font-bold text-aura-gold/60">{annee.numero}</span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-black/60">Année {annee.numero}</p>
                <h2 className="font-display mt-1 text-2xl font-bold text-aura-navy">{annee.titre}</h2>
                <ul className="mt-6 space-y-3">
                  {annee.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-black/70">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-aura-gold" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
