import type { Metadata } from "next";

// Pages de connexion : utiles aux membres, inutiles dans les moteurs de recherche.
export const metadata: Metadata = {
  title: "Connexion membre",
  description: "Accès à l'espace membres de L'AURA.",
  robots: { index: false, follow: true },
};

export default function ConnexionLayout({ children }: LayoutProps<"/connexion">) {
  return children;
}
