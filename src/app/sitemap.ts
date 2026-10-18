import type { MetadataRoute } from "next";
import { PAGES_PUBLIQUES, urlSite } from "@/lib/seo";
import { FONDATEURS } from "@/lib/fondateurs";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = urlSite();
  const pages = PAGES_PUBLIQUES.map((page) => ({
    url: `${base}${page.chemin}`,
    changeFrequency: page.frequence,
    priority: page.priorite,
  }));
  const profils = FONDATEURS.map((f) => ({
    url: `${base}/fondateurs/${f.slug}`,
    changeFrequency: "yearly" as const,
    priority: 0.4,
  }));
  return [...pages, ...profils];
}
