"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { estActif, type NavLink } from "@/components/nav-links";

export function MobileNav({
  links,
  isAuthenticated,
  signOutAction,
}: {
  links: NavLink[];
  isAuthenticated: boolean;
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  // Le menu est mémorisé « ouvert pour la page X » : il se referme tout seul quand la page change.
  const [ouvertSur, setOuvertSur] = useState<string | null>(null);
  const open = ouvertSur !== null && ouvertSur === pathname;
  const conteneurRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);

  const fermer = useCallback((rendreFocus = false) => {
    setOuvertSur(null);
    if (rendreFocus) boutonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    function surTouche(e: KeyboardEvent) {
      if (e.key === "Escape") fermer(true);
    }
    function surClic(e: PointerEvent) {
      if (conteneurRef.current && !conteneurRef.current.contains(e.target as Node)) fermer();
    }

    // Bloque le défilement de la page en arrière-plan.
    const overflowInitial = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", surTouche);
    document.addEventListener("pointerdown", surClic);
    return () => {
      document.body.style.overflow = overflowInitial;
      document.removeEventListener("keydown", surTouche);
      document.removeEventListener("pointerdown", surClic);
    };
  }, [open, fermer]);

  const classeLien = (actif: boolean) =>
    `flex items-center border-b border-black/5 py-3 text-sm font-medium transition-colors hover:text-aura-red ${
      actif ? "border-l-2 border-l-aura-red pl-3 text-aura-navy" : "text-aura-navy/80"
    }`;

  return (
    <div ref={conteneurRef} className="lg:hidden">
      <button
        ref={boutonRef}
        type="button"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={open}
        aria-controls="menu-mobile"
        onClick={() => (open ? fermer() : setOuvertSur(pathname))}
        className="flex h-11 w-11 items-center justify-center text-aura-navy transition-colors hover:text-aura-red"
      >
        {open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
      </button>

      {open && (
        <>
          {/* Voile cliquable (hauteur explicite : le backdrop-blur de l'en-tête sert de bloc conteneur aux éléments fixes). */}
          <div aria-hidden onClick={() => fermer()} className="fixed inset-x-0 top-16 z-30 h-[calc(100dvh-4rem)] bg-aura-navy/40" />
          <div
            id="menu-mobile"
            className="fixed inset-x-0 top-16 z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-black/10 bg-white shadow-lg"
          >
            <nav aria-label="Navigation principale (mobile)" className="flex flex-col px-6 py-4">
              {links.map((link) => {
                const actif = estActif(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={actif ? "page" : undefined}
                    onClick={() => fermer()}
                    className={classeLien(actif)}
                  >
                    {link.label}
                  </Link>
                );
              })}

              {isAuthenticated ? (
                <div className="mt-4 flex flex-col gap-3">
                  <Link
                    href="/membres"
                    aria-current={estActif(pathname, "/membres") ? "page" : undefined}
                    onClick={() => fermer()}
                    className="border-2 border-aura-navy bg-aura-navy px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-transparent hover:text-aura-navy"
                  >
                    Espace membres
                  </Link>
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className="w-full py-3 text-center text-sm font-medium text-aura-navy/80 transition-colors hover:text-aura-red"
                    >
                      Déconnexion
                    </button>
                  </form>
                </div>
              ) : (
                <div className="mt-4 flex flex-col gap-3">
                <Link
                  href="/devenir-membre"
                  aria-current={estActif(pathname, "/devenir-membre") ? "page" : undefined}
                  onClick={() => fermer()}
                  className="border-2 border-aura-gold bg-aura-gold px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-aura-navy transition-colors hover:bg-transparent"
                >
                  Devenir membre
                </Link>
                <Link
                  href="/connexion"
                  aria-current={estActif(pathname, "/connexion") ? "page" : undefined}
                  onClick={() => fermer()}
                  className="border-2 border-aura-navy bg-aura-navy px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-transparent hover:text-aura-navy"
                >
                  Connexion membre
                </Link>
                </div>
              )}
            </nav>
          </div>
        </>
      )}
    </div>
  );
}
