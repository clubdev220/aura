export type NavLink = { href: string; label: string };

export const navLinks: NavLink[] = [
  { href: "/", label: "Accueil" },
  { href: "/a-propos", label: "Qui sommes-nous" },
  { href: "/fondateurs", label: "Fondateurs" },
  { href: "/mission", label: "Mission & objectifs" },
  { href: "/plan-action", label: "Plan d'action" },
  { href: "/actualites", label: "Actualités" },
  { href: "/evenements", label: "Événements" },
  { href: "/contact", label: "Contact" },
];

/** Un lien est actif sur sa page et sur ses sous-pages (sauf l'accueil, actif uniquement sur « / »). */
export function estActif(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
