import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { CANONICAL_ORIGIN } from "@/lib/seo";

/**
 * Production (site.url = https://evermerry.ca): crawl everything except private
 * routes, sitemap on evermerry.ca. Any other build (a preview deployment, a
 * staging URL) blocks all crawling so it can never compete with the real site.
 */
export default function robots(): MetadataRoute.Robots {
  if (site.url !== CANONICAL_ORIGIN) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/cart", "/dev/"] }],
    sitemap: `${CANONICAL_ORIGIN}/sitemap.xml`,
    host: CANONICAL_ORIGIN,
  };
}
