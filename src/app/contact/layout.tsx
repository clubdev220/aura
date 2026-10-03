import { metadataPage } from "@/lib/seo";

// Métadonnées de la section (fichier séparé de page.tsx pour limiter les conflits avec l'étape « comptes »).
export const metadata = metadataPage({
  titre: "Contact",
  description:
    "Une question, un projet de partenariat ou une demande de collaboration ? Écrivez à l'équipe de L'AURA.",
  chemin: "/contact",
});

export default function ContactLayout({ children }: LayoutProps<"/contact">) {
  return children;
}
