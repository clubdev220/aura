import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ChangementObligatoire } from "./compte/changement-obligatoire";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function MembresLayout({ children }: LayoutProps<"/membres">) {
  const session = await auth();
  const isAdmin = session?.user.role === "ADMIN";

  // Étape 3 : mot de passe temporaire à remplacer avant tout accès (lu en base, pas dans le JWT).
  const doitChangerMotDePasse = session?.user.id
    ? (await prisma.user.findUnique({ where: { id: session.user.id }, select: { doitChangerMotDePasse: true } }))
        ?.doitChangerMotDePasse
    : false;
  if (doitChangerMotDePasse) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <ChangementObligatoire />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12 md:flex-row md:gap-8">
      <aside className="shrink-0 md:w-56">
        <nav className="flex gap-2 overflow-x-auto pb-2 md:flex-col md:space-y-1 md:overflow-visible md:pb-0">
          <Link
            href="/membres"
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
          >
            Tableau de bord
          </Link>
          <Link
            href="/membres/annuaire"
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
          >
            Annuaire des membres
          </Link>
          <Link
            href="/membres/actualites"
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
          >
            Actualités
          </Link>
          <Link
            href="/membres/evenements"
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
          >
            Événements
          </Link>
          <Link
            href="/membres/documents"
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
          >
            Documents
          </Link>
          <Link
            href="/membres/compte"
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
          >
            Mon compte
          </Link>
          {isAdmin && (
            <>
              <div className="hidden pt-4 text-xs font-semibold uppercase tracking-wide text-black/60 md:block">
                Administration
              </div>
              <Link
                href="/membres/administration/apercu"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
              >
                Vue d&rsquo;ensemble
              </Link>
              <Link
                href="/membres/administration"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
              >
                Gestion des membres
              </Link>
              <Link
                href="/membres/administration/cotisations"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
              >
                Adhésions & cotisations
              </Link>
              <Link
                href="/membres/administration/actualites"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
              >
                Actualités
              </Link>
              <Link
                href="/membres/administration/evenements"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
              >
                Événements
              </Link>
              <Link
                href="/membres/administration/documents"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
              >
                Documents internes
              </Link>
              <Link
                href="/membres/administration/conseil"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-aura-navy hover:bg-black/5"
              >
                Conseil d&rsquo;administration
              </Link>
            </>
          )}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
