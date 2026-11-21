import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { DESCRIPTION_SITE, IMAGE_OG, NOM_SITE, urlSite } from "@/lib/seo";
import "./globals.css";

const fraunces = localFont({
  variable: "--font-display",
  src: [
    { path: "../fonts/Fraunces.ttf", weight: "100 900", style: "normal" },
    { path: "../fonts/Fraunces-Italic.ttf", weight: "100 900", style: "italic" },
  ],
  display: "swap",
});

const karla = localFont({
  variable: "--font-body",
  src: [
    { path: "../fonts/Karla.ttf", weight: "200 800", style: "normal" },
    { path: "../fonts/Karla-Italic.ttf", weight: "200 800", style: "italic" },
  ],
  display: "swap",
});

const TITRE_ACCUEIL = "L'AURA — L'excellence au service du codéveloppement";

export const metadata: Metadata = {
  metadataBase: new URL(urlSite()),
  title: {
    template: `%s — ${NOM_SITE}`,
    default: TITRE_ACCUEIL,
  },
  description: DESCRIPTION_SITE,
  applicationName: NOM_SITE,
  openGraph: {
    type: "website",
    locale: "fr_CA",
    siteName: NOM_SITE,
    title: TITRE_ACCUEIL,
    description: DESCRIPTION_SITE,
    url: "/",
    images: [IMAGE_OG],
  },
  twitter: {
    card: "summary_large_image",
    title: TITRE_ACCUEIL,
    description: DESCRIPTION_SITE,
    images: [IMAGE_OG.url],
  },
};

export const viewport: Viewport = {
  themeColor: "#14213d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr-CA" className={`${fraunces.variable} ${karla.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-body">
        <a
          href="#contenu"
          className="sr-only bg-aura-navy text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:px-4 focus:py-3"
        >
          Aller au contenu
        </a>
        <SiteHeader />
        <main id="contenu" tabIndex={-1} className="flex-1 scroll-mt-16 focus:outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
