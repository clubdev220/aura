import { metadataPage } from "@/lib/seo";

// Métadonnées de la section (fichier séparé de page.tsx pour limiter les conflits avec l'étape « contenu »).
export const metadata = metadataPage({
  titre: "Actualités",
  description:
    "Annonces, événements et avancées du plan d'action stratégique de L'AURA entre le Canada et l'Afrique.",
  chemin: "/actualites",
});

export default function ActualitesLayout({ children }: LayoutProps<"/actualites">) {
  return children;
}
