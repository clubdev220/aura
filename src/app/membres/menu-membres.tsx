"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CalendarPlus,
  ChartColumn,
  FileText,
  FolderLock,
  Landmark,
  LayoutDashboard,
  Newspaper,
  SquarePen,
  UserCog,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type EntreeMenu = { href: string; label: string; icone: LucideIcon };

const entreesMembre: EntreeMenu[] = [
  { href: "/membres", label: "Tableau de bord", icone: LayoutDashboard },
  { href: "/membres/annuaire", label: "Annuaire des membres", icone: Users },
  { href: "/membres/actualites", label: "Actualités", icone: Newspaper },
  { href: "/membres/evenements", label: "Événements", icone: CalendarDays },
  { href: "/membres/documents", label: "Documents", icone: FileText },
  { href: "/membres/compte", label: "Mon compte", icone: UserRound },
];

const entreesAdmin: EntreeMenu[] = [
  { href: "/membres/administration/apercu", label: "Vue d’ensemble", icone: ChartColumn },
  { href: "/membres/administration", label: "Gestion des membres", icone: UserCog },
  { href: "/membres/administration/cotisations", label: "Adhésions & cotisations", icone: Wallet },
  { href: "/membres/administration/actualites", label: "Actualités", icone: SquarePen },
  { href: "/membres/administration/evenements", label: "Événements", icone: CalendarPlus },
  { href: "/membres/administration/documents", label: "Documents internes", icone: FolderLock },
  { href: "/membres/administration/conseil", label: "Conseil d’administration", icone: Landmark },
];

/**
 * Entrée active : celle dont l'adresse est le plus long préfixe de la page courante
 * (ex. /membres/administration/membres/123 → « Gestion des membres »).
 */
function entreeActive(pathname: string, entrees: EntreeMenu[]): string | undefined {
  return entrees
    .filter((e) => pathname === e.href || pathname.startsWith(`${e.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

function Lien({ entree, actif }: { entree: EntreeMenu; actif: boolean }) {
  const Icone = entree.icone;
  return (
    <Link
      href={entree.href}
      aria-current={actif ? "page" : undefined}
      className={`flex items-center gap-3 whitespace-nowrap px-3 py-2.5 text-sm font-medium transition-colors ${
        actif ? "bg-aura-gold font-semibold text-aura-navy" : "text-white/85 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icone size={18} aria-hidden className="shrink-0" />
      {entree.label}
    </Link>
  );
}

export function MenuMembres({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname() ?? "";
  const toutes = isAdmin ? [...entreesMembre, ...entreesAdmin] : entreesMembre;
  const active = entreeActive(pathname, toutes);

  return (
    <nav
      aria-label="Espace membres"
      className="zone-sombre flex gap-1 overflow-x-auto bg-aura-navy p-2 md:flex-col md:overflow-visible md:p-3"
    >
      {entreesMembre.map((e) => (
        <Lien key={e.href} entree={e} actif={e.href === active} />
      ))}
      {isAdmin && (
        <>
          <div className="hidden px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wide text-aura-gold md:block">
            Administration
          </div>
          {/* Sur mobile, simple séparateur vertical entre les deux groupes */}
          <span aria-hidden className="my-2 w-px shrink-0 bg-white/20 md:hidden" />
          {entreesAdmin.map((e) => (
            <Lien key={e.href} entree={e} actif={e.href === active} />
          ))}
        </>
      )}
    </nav>
  );
}
