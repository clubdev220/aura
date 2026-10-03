"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

type NavLink = { href: string; label: string };

export function MobileNav({
  links,
  isAuthenticated,
  signOutAction,
}: {
  links: NavLink[];
  isAuthenticated: boolean;
  signOutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="xl:hidden">
      <button
        type="button"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-11 items-center justify-center text-aura-navy"
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>

      {open && (
        <div className="fixed inset-x-0 top-[64px] z-40 max-h-[calc(100vh-64px)] overflow-y-auto border-t border-black/10 bg-white shadow-lg">
          <nav aria-label="Navigation principale" className="flex flex-col px-6 py-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="border-b border-black/5 py-3 text-sm font-medium text-aura-navy/80"
              >
                {link.label}
              </Link>
            ))}

            {isAuthenticated ? (
              <div className="mt-4 flex flex-col gap-3">
                <Link
                  href="/membres"
                  onClick={() => setOpen(false)}
                  className="border-2 border-aura-navy bg-aura-navy px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-white"
                >
                  Espace membres
                </Link>
                <form action={signOutAction}>
                  <button className="w-full py-3 text-center text-sm font-medium text-aura-navy/70">
                    Déconnexion
                  </button>
                </form>
              </div>
            ) : (
              <Link
                href="/connexion"
                onClick={() => setOpen(false)}
                className="mt-4 border-2 border-aura-navy bg-aura-navy px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-white"
              >
                Connexion membre
              </Link>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
