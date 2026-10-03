"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { estActif, type NavLink } from "@/components/nav-links";

/** Navigation principale (écrans ≥ lg) avec indication de la page active. */
export function NavPrincipale({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation principale" className="hidden lg:block">
      <ul className="flex items-center gap-3 xl:gap-6">
        {links.map((link) => {
          const actif = estActif(pathname, link.href);
          return (
            // Entre lg et xl, l'emblème du logo mène à l'accueil : le lien « Accueil » est masqué pour gagner de la place.
            <li key={link.href} className={link.href === "/" ? "hidden xl:list-item" : undefined}>
              <Link
                href={link.href}
                aria-current={actif ? "page" : undefined}
                className={`relative whitespace-nowrap py-2 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:bg-aura-red after:transition-transform hover:text-aura-red ${
                  actif ? "text-aura-navy after:scale-x-100" : "text-aura-navy/80 after:scale-x-0 hover:after:scale-x-100"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
