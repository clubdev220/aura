import Link from "next/link";
import Image from "next/image";
import { LogOut } from "lucide-react";
import { auth, signOut } from "@/lib/auth";
import { MobileNav } from "@/components/mobile-nav";
import { NavPrincipale } from "@/components/nav-principale";
import { navLinks } from "@/components/nav-links";

const boutonPrincipal =
  "whitespace-nowrap border-2 border-aura-navy bg-aura-navy px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-transparent hover:text-aura-navy";

export async function SiteHeader() {
  const session = await auth();

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-black/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="L'AURA — Accueil">
          <Image src="/logo-aura-embleme.png" alt="" width={40} height={40} className="h-10 w-10" />
          <span className="font-display text-lg font-bold tracking-wide text-aura-navy lg:hidden xl:inline">L&rsquo;AURA</span>
        </Link>

        <NavPrincipale links={navLinks} />

        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          {session ? (
            <>
              <Link href="/membres" className={boutonPrincipal}>
                Espace membres
              </Link>
              <form action={handleSignOut}>
                <button
                  type="submit"
                  aria-label="Déconnexion"
                  title="Déconnexion"
                  className="flex items-center gap-2 whitespace-nowrap p-2 text-sm font-medium text-aura-navy/80 transition-colors hover:text-aura-red"
                >
                  <LogOut size={18} aria-hidden />
                  <span className="hidden xl:inline">Déconnexion</span>
                </button>
              </form>
            </>
          ) : (
            <Link href="/connexion" className={boutonPrincipal}>
              Connexion membre
            </Link>
          )}
        </div>

        <MobileNav links={navLinks} isAuthenticated={!!session} signOutAction={handleSignOut} />
      </div>
    </header>
  );
}
