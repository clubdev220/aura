import type { MetadataRoute } from "next";
import { PAGES_PUBLIQUES, urlSite } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = urlSite();
  return PAGES_PUBLIQUES.map((page) => ({
    url: `${base}${page.chemin}`,
    changeFrequency: page.frequence,
    priority: page.priorite,
  }));
}
