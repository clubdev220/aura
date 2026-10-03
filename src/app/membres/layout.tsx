import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ChangementObligatoire } from "./compte/changement-obligatoire";
import { MenuMembres } from "./menu-membres";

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
      <aside className="shrink-0 md:w-64">
        <MenuMembres isAdmin={isAdmin} />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
