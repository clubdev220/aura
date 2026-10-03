import Link from "next/link";
import Image from "next/image";
import { auth, signOut } from "@/lib/auth";
import { MobileNav } from "@/components/mobile-nav";

const navLinks = [
  { href: "/", label: "Accueil" },
  { href: "/a-propos", label: "Qui sommes-nous" },
  { href: "/mission", label: "Mission & objectifs" },
  { href: "/plan-action", label: "Plan d'action" },
  { href: "/actualites", label: "Actualités" },
  { href: "/contact", label: "Contact" },
];

export async function SiteHeader() {
  const session = await auth();

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-black/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center">
          <Image src="/logo-aura.png" alt="L'AURA" width={40} height={40} className="rounded-full" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden gap-5 xl:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-sm font-medium text-aura-navy/80 transition hover:text-aura-red"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 xl:flex">
          {session ? (
            <>
              <Link
                href="/membres"
                className="whitespace-nowrap border-2 border-aura-navy bg-aura-navy px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-transparent hover:text-aura-navy"
              >
                Espace membres
              </Link>
              <form action={handleSignOut}>
                <button className="whitespace-nowrap text-sm font-medium text-aura-navy/70 hover:text-aura-red">
                  Déconnexion
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/connexion"
              className="whitespace-nowrap border-2 border-aura-navy bg-aura-navy px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-transparent hover:text-aura-navy"
            >
              Connexion membre
            </Link>
          )}
        </div>

        <MobileNav links={navLinks} isAuthenticated={!!session} signOutAction={handleSignOut} />
      </div>
    </header>
  );
}
