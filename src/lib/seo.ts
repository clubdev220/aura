import type { Metadata } from "next";

/** Nom affiché dans les titres (`%s — L'AURA`) et dans Open Graph. */
export const NOM_SITE = "L'AURA";

export const DESCRIPTION_SITE =
  "L'AURA (Transition Partenariale) est une organisation à but non lucratif qui jette un pont culturel, économique et professionnel entre le Canada et l'Afrique.";

/**
 * URL publique du site, sans barre oblique finale.
 * Lue depuis NEXT_PUBLIC_SITE_URL (ou AUTH_URL à défaut), avec un repli sur le domaine de l'association.
 */
export function urlSite(): string {
  const brute = process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || "https://laura-ca.com";
  try {
    return new URL(brute).origin;
  } catch {
    return "https://laura-ca.com";
  }
}

export const IMAGE_OG = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Logo de L'AURA — L'excellence au service du codéveloppement",
};

/** Pages publiques indexables (utilisées par le sitemap). */
export const PAGES_PUBLIQUES = [
  { chemin: "/", priorite: 1, frequence: "monthly" },
  { chemin: "/a-propos", priorite: 0.8, frequence: "yearly" },
  { chemin: "/mission", priorite: 0.8, frequence: "yearly" },
  { chemin: "/plan-action", priorite: 0.7, frequence: "yearly" },
  { chemin: "/actualites", priorite: 0.7, frequence: "weekly" },
  { chemin: "/evenements", priorite: 0.7, frequence: "weekly" },
  { chemin: "/devenir-membre", priorite: 0.8, frequence: "yearly" },
  { chemin: "/conseil", priorite: 0.5, frequence: "yearly" },
  { chemin: "/fondateurs", priorite: 0.6, frequence: "yearly" },
  { chemin: "/contact", priorite: 0.5, frequence: "yearly" },
] as const;

/**
 * Métadonnées d'une page publique : titre (complété par le gabarit `%s — L'AURA`),
 * description, URL canonique et Open Graph (le champ openGraph n'étant pas fusionné
 * en profondeur par Next.js, on le reconstruit entièrement ici).
 */
export function metadataPage({
  titre,
  description,
  chemin,
}: {
  titre: string;
  description: string;
  chemin: string;
}): Metadata {
  return {
    title: titre,
    description,
    alternates: { canonical: chemin },
    openGraph: {
      type: "website",
      locale: "fr_CA",
      siteName: NOM_SITE,
      title: `${titre} — ${NOM_SITE}`,
      description,
      url: chemin,
      images: [IMAGE_OG],
    },
    twitter: {
      card: "summary_large_image",
      title: `${titre} — ${NOM_SITE}`,
      description,
      images: [IMAGE_OG.url],
    },
  };
}
