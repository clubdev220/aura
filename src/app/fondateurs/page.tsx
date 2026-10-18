import Image from "next/image";
import Link from "next/link";
import { metadataPage } from "@/lib/seo";
import { WeavePattern } from "@/components/weave-pattern";

export const metadata = metadataPage({
  titre: "Nos fondateurs",
  description:
    "L'équipe fondatrice de L'AURA : les personnes qui ont lancé la transition partenariale entre le Canada, le Québec et l'Afrique.",
  chemin: "/fondateurs",
});

const fondateurs = [
  {
    prenom: "Adama",
    nom: "Goussa",
    photo: "/images/fondateurs/adama-goussa.webp",
    description: "",
  },
  {
    prenom: "Afou",
    nom: "Coulibaly",
    photo: "/images/fondateurs/afou-coulibaly.webp",
    description: "",
  },
  {
    prenom: "David Modeste",
    nom: "Ouangrawa",
    photo: "/images/fondateurs/david-ouangrawa.webp",
    description: "",
  },
  {
    prenom: "Espoir",
    nom: "Millogo",
    photo: "/images/fondateurs/espoir-millogo.webp",
    description: "",
  },
  {
    prenom: "Flora Inès",
    nom: "Zongo",
    photo: "/images/fondateurs/flora-zongo.webp",
    description: "",
  },
  {
    prenom: "Yacine",
    nom: "Forgo",
    photo: "/images/fondateurs/forgo-yacine.webp",
    description: "",
  },
  {
    prenom: "Gaël",
    nom: "Ouedraogo",
    photo: "/images/fondateurs/gael-ouedraogo.webp",
    description: "",
  },
  {
    prenom: "Manuella",
    nom: "Ouedraogo",
    photo: "/images/fondateurs/manuella-ouedraogo.webp",
    description: "",
  },
  {
    prenom: "Salam",
    nom: "Yameogo",
    photo: "/images/fondateurs/salam-yameogo.webp",
    description: "",
  },
  {
    prenom: "Yaya",
    nom: "Etiabi",
    photo: "/images/fondateurs/yaya-etiabi.webp",
    description: "",
  },
  {
    prenom: "Prénom",
    nom: "À identifier",
    photo: "/images/fondateurs/ingenieur-hydraulique.webp",
    description: "",
  },
];

export default function FondateursPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-aura-navy py-24 text-white">
        <WeavePattern className="text-aura-gold" opacity={0.08} />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aura-gold">Équipe fondatrice</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">Nos fondateurs</h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg text-white/70">
            Une équipe initiale de 11 personnes a lancé L&rsquo;AURA — Transition Partenariale. Voici celles et
            ceux qui portent le codéveloppement entre le Canada, le Québec et l&rsquo;Afrique.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-20">
        <ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {fondateurs.map((f) => (
            <li key={f.photo}>
              <div className="relative aspect-[3/4] overflow-hidden bg-black/[.06]">
                <Image
                  src={f.photo}
                  alt={`${f.prenom} ${f.nom}`}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                  className="object-cover"
                />
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.15em] text-aura-gold-dark">Fondateur</p>
              <h2 className="font-display mt-1 text-xl font-bold text-aura-navy">
                {f.prenom} {f.nom}
              </h2>
              {f.description && <p className="mt-2 text-sm text-black/60">{f.description}</p>}
            </li>
          ))}
        </ul>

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
