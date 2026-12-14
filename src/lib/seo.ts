import type { Metadata } from "next";
import { site } from "@/config/site";

/** The one canonical production origin. Every other host (www, preview deployments) is never indexed. */
export const CANONICAL_ORIGIN = "https://evermerry.ca";

/** The site's main title and description, for search results and link previews. */
export const HOME_TITLE = "EverMerry | Bring the Magic of Christmas Home";
export const HOME_DESCRIPTION =
  "Find your perfect Christmas tree at EverMerry. Explore beautiful Christmas trees, convenient delivery across Toronto and the GTA, and accessories to make your home feel magical.";

/**
 * Social share image, 1200×630, built from brand assets (the EverMerry logo and
 * the living-room tree photo) by tools/social/share-card.html. It carries no
 * delivery times or prices, so it cannot go out of date. Absolute HTTPS through metadataBase.
 */
export const shareImage = {
  url: "/images/social/evermerry-share.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "EverMerry logo beside a decorated Christmas tree in a living room, with the words Bring the Magic of Christmas Home",
};

/**
 * Per-page canonical URL and social-sharing data. Next.js resolves the paths
 * against `metadataBase` (site.url = https://evermerry.ca in production), so
 * canonical, og:url and og:image are always absolute HTTPS URLs on evermerry.ca.
 * `path: null` (root layout): shared social data only, no canonical to inherit.
 */
export function pageSeo(path: string | null, title?: string, description?: string): Metadata {
  return {
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      siteName: site.name,
      locale: "en_CA",
      type: "website",
      ...(path ? { url: path } : {}),
      title: title ? `${title} | ${site.name}` : HOME_TITLE,
      description: description ?? HOME_DESCRIPTION,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title: title ? `${title} | ${site.name}` : HOME_TITLE,
      description: description ?? HOME_DESCRIPTION,
      images: [{ url: shareImage.url, alt: shareImage.alt, width: shareImage.width, height: shareImage.height }],
    },
  };
}
