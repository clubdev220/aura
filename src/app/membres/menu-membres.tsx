"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CalendarPlus,
  ChartColumn,
  FileText,
  FolderLock,
  History,
  Inbox,
  Landmark,
  LayoutDashboard,
  Mail,
  Newspaper,
  Settings,
  SquarePen,
  Ticket,
  UserCog,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { aPermission, LIBELLES_ROLE, type Permission, type Role } from "@/lib/permissions";

type EntreeMenu = { href: string; label: string; icone: LucideIcon; permission?: Permission };

const entreesMembre: EntreeMenu[] = [
  { href: "/membres", label: "Tableau de bord", icone: LayoutDashboard },
  { href: "/membres/annuaire", label: "Annuaire des membres", icone: Users },
  { href: "/membres/actualites", label: "Actualités", icone: Newspaper },
  { href: "/membres/evenements", label: "Événements", icone: CalendarDays },
  { href: "/membres/documents", label: "Documents", icone: FileText },
  { href: "/membres/compte", label: "Mon compte", icone: UserRound },
];

const entreesAdmin: EntreeMenu[] = [
  { href: "/membres/administration/apercu", label: "Vue d’ensemble", icone: ChartColumn, permission: "apercu.voir" },
  { href: "/membres/administration/adhesions", label: "Demandes d’adhésion", icone: Inbox, permission: "adhesions.valider" },
  { href: "/membres/administration", label: "Gestion des membres", icone: UserCog, permission: "membres.voir" },
  { href: "/membres/administration/cotisations", label: "Adhésions & cotisations", icone: Wallet, permission: "cotisations.gerer" },
  { href: "/membres/administration/actualites", label: "Actualités", icone: SquarePen, permission: "actualites.gerer" },
  { href: "/membres/administration/evenements", label: "Événements", icone: CalendarPlus, permission: "evenements.gerer" },
  { href: "/membres/administration/inscriptions", label: "Inscriptions aux événements", icone: Ticket, permission: "evenements.inscriptions" },
  { href: "/membres/administration/documents", label: "Documents internes", icone: FolderLock, permission: "documents.gerer" },
  { href: "/membres/administration/conseil", label: "Conseil d’administration", icone: Landmark, permission: "conseil.gerer" },
  { href: "/membres/administration/journal", label: "Journal des actions", icone: History, permission: "journal.voir" },
  { href: "/membres/administration/parametres", label: "Paramètres", icone: Settings, permission: "parametres.gerer" },
  { href: "/membres/administration/courriels", label: "Courriels", icone: Mail, permission: "journal.voir" },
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

export function MenuMembres({ role }: { role: Role }) {
  const pathname = usePathname() ?? "";
  // Le menu n'affiche que les zones d'administration permises ; l'accès reste contrôlé côté serveur.
  const admin = entreesAdmin.filter((e) => !e.permission || aPermission(role, e.permission));
  const active = entreeActive(pathname, [...entreesMembre, ...admin]);

  return (
    <nav
      aria-label="Espace membres"
      className="zone-sombre flex gap-1 overflow-x-auto bg-aura-navy p-2 md:flex-col md:overflow-visible md:p-3"
    >
      {entreesMembre.map((e) => (
        <Lien key={e.href} entree={e} actif={e.href === active} />
      ))}
      {admin.length > 0 && (
        <>
          <div className="hidden px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wide text-aura-gold md:block">
            Administration · {LIBELLES_ROLE[role]}
          </div>
          {/* Sur mobile, simple séparateur vertical entre les deux groupes */}
          <span aria-hidden className="my-2 w-px shrink-0 bg-white/20 md:hidden" />
          {admin.map((e) => (
            <Lien key={e.href} entree={e} actif={e.href === active} />
          ))}
        </>
      )}
    </nav>
  );
}
