import { metadataPage } from "@/lib/seo";
import { PhotoHero } from "@/components/photo-hero";
import { WeavePattern } from "@/components/weave-pattern";

export const metadata = metadataPage({
  titre: "Mission & objectifs",
  description:
    "La mission de L'AURA : favoriser l'excellence, l'intégration et le codéveloppement entre le Canada et l'Afrique à travers 10 objets fondamentaux.",
  chemin: "/mission",
});

const objets = [
  {
    titre: "Référence unique en codéveloppement",
    texte:
      "Établir une plateforme institutionnelle et une référence unique canadienne dédiée au codéveloppement économique, commercial, culturel, sportif et professionnel entre le Canada et l'Afrique.",
  },
  {
    titre: "Facilitation commerciale et accès aux marchés",
    texte:
      "Structurer des corridors d'affaires sécurisés afin de faciliter l'import-export et d'assurer la conformité réglementaire pour l'insertion des produits africains sur le marché canadien.",
  },
  {
    titre: "Forums économiques et réseautage",
    texte:
      "Concevoir, planifier et organiser des forums d'affaires, des foires commerciales, des tables rondes et des délégations économiques bilatérales.",
  },
  {
    titre: "Transfert de compétences",
    texte:
      "Faciliter la circulation des savoirs, des expertises et des innovations entre le Canada et les pays africains pour renforcer les capacités techniques et institutionnelles.",
  },
  {
    titre: "Soutien à l'implantation d'entreprises",
    texte:
      "Accompagner les entrepreneurs, investisseurs et organisations souhaitant s'établir ou étendre leurs activités au Canada ou en Afrique.",
  },
  {
    titre: "Promotion de l'excellence et leadership culturel",
    texte:
      "Valoriser les initiatives exemplaires et stimuler le leadership, incluant le soutien à des projets régionaux tels que Miss Saguenay–Lac-Saint-Jean.",
  },
  {
    titre: "Valorisation par le sport",
    texte:
      "Promouvoir l'intégration sociale, la santé et le rayonnement des diasporas via des événements sportifs fédérateurs, notamment la CAN montréalaise.",
  },
  {
    titre: "Codéveloppement économique",
    texte:
      "Favoriser des partenariats durables, des projets structurants et des investissements responsables contribuant à la croissance inclusive.",
  },
  {
    titre: "Renforcement des réseaux",
    texte:
      "Créer des plateformes de collaboration active entre institutions, entreprises, chercheurs, acteurs culturels et membres des diasporas africaines.",
  },
  {
    titre: "Appui aux initiatives communautaires",
    texte:
      "Soutenir les projets sociaux, culturels, sportifs et économiques portés par les communautés et diasporas africaines établies au Canada.",
  },
];

export default function MissionPage() {
  return (
    <div>
      <PhotoHero
        src="/images/poignee-de-main-partenaires.webp"
        alt="Poignée de main entre deux partenaires en Afrique"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Notre mission</p>
        <h1 className="font-display mt-4 text-3xl font-bold min-[360px]:text-4xl sm:text-5xl">
          Favoriser l&rsquo;excellence, l&rsquo;intégration et le codéveloppement
        </h1>
        <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
          Par le transfert de connaissances, le rayonnement régional, l&rsquo;innovation collaborative et
          l&rsquo;accompagnement des initiatives des diasporas.
        </p>
      </PhotoHero>

      <section className="mx-auto max-w-4xl px-6 py-24">
        <div className="mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold-dark">
            Nos engagements
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold text-aura-navy">
            Les 10 objets de l&rsquo;organisation
          </h2>
        </div>

        <ol>
          {objets.map((objet, i) => (
            <li key={objet.titre} className="grid gap-4 border-t border-black/10 py-8 first:pt-0 sm:grid-cols-[4rem_1fr]">
              <span aria-hidden className="font-display text-4xl font-bold text-aura-gold/70">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="font-semibold text-aura-navy">{objet.titre}</h3>
                <p className="mt-2 text-sm text-black/60">{objet.texte}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative overflow-hidden bg-black/[.03] py-20">
        <WeavePattern className="text-aura-navy" opacity={0.05} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="font-display text-3xl italic text-aura-navy">
            &laquo; Unir nos talents, bâtir nos avenirs &raquo;
          </p>
        </div>
      </section>
    </div>
  );
}
