import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin } from "lucide-react";

const colonnes = [
  {
    titre: "Organisation",
    liens: [
      { href: "/a-propos", label: "Qui sommes-nous" },
      { href: "/mission", label: "Mission & objectifs" },
      { href: "/plan-action", label: "Plan d'action 2026-2030" },
      { href: "/conseil", label: "Notre conseil" },
      { href: "/fondateurs", label: "Nos fondateurs" },
    ],
  },
  {
    titre: "Ressources",
    liens: [
      { href: "/actualites", label: "Actualités" },
      { href: "/evenements", label: "Événements" },
      { href: "/contact", label: "Contact" },
      { href: "/devenir-membre", label: "Devenir membre" },
      { href: "/connexion", label: "Espace membres" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="zone-sombre mt-auto border-t border-black/10 bg-aura-navy text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
              <Image src="/logo-aura-embleme.png" alt="" width={28} height={28} className="h-7 w-7" />
            </span>
            <span className="font-display text-lg font-bold text-white">L&rsquo;AURA</span>
          </div>
          <p className="mt-3 text-sm text-white/70">
            L&rsquo;excellence au service du codéveloppement entre le Canada et l&rsquo;Afrique.
          </p>
        </div>

        {colonnes.map((col) => (
          <div key={col.titre}>
            <p className="text-sm font-semibold uppercase tracking-wide text-aura-gold">{col.titre}</p>
            <ul className="mt-4 space-y-2">
              {col.liens.map((lien) => (
                <li key={lien.href}>
                  <Link
                    href={lien.href}
                    className="text-sm text-white/75 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    {lien.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-aura-gold">Contact</p>
          <ul className="mt-4 space-y-3 text-sm text-white/75">
            <li className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden />
              <span>Québec, Canada</span>
            </li>
            <li className="flex min-w-0 items-start gap-2">
              <Mail size={16} className="mt-0.5 shrink-0" aria-hidden />
              <a
                href="mailto:contact@laura-ca.com"
                className="break-all underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                contact@laura-ca.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-6">
        <div className="mx-auto max-w-6xl px-6 text-xs text-white/70">
          Canada · Québec · Afrique — © {new Date().getFullYear()} L&rsquo;AURA — Transition Partenariale
        </div>
      </div>
    </footer>
  );
}
