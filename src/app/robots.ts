import type { MetadataRoute } from "next";
import { urlSite } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const base = urlSite();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/membres", "/api/"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
