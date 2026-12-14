import type { NextConfig } from "next";

// EM_PREVIEW=1 builds a static-friendly preview (plain image files) into its own folder.
const preview = process.env.EM_PREVIEW === "1";

const nextConfig: NextConfig = {
  ...(preview ? { distDir: ".next-preview" } : {}),
  // The static preview is not the real site: no Meta Pixel there (it would also be blocked by the preview's CSP).
  ...(preview ? { env: { NEXT_PUBLIC_META_PIXEL_ID: "" } } : {}),
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Single-product site: former product URLs lead to the offer.
  async redirects() {
    return [
      { source: "/products/:handle", destination: "/#offer", permanent: false },
      // www.evermerry.ca → https://evermerry.ca (same path and query), one permanent hop.
      { source: "/:path*", has: [{ type: "host", value: "www.evermerry.ca" }], destination: "https://evermerry.ca/:path*", permanent: true },
    ];
  },
  async headers() {
    return [
      // Browsers keep using HTTPS for evermerry.ca once they have seen it (no preload, no subdomain lock-in).
      { source: "/:path*", has: [{ type: "host", value: "evermerry.ca" }], headers: [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] },
      // Any host other than the canonical one (preview or platform URLs) is never indexed.
      { source: "/:path*", missing: [{ type: "host", value: "evermerry.ca" }], headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  images: {
    unoptimized: preview,
    formats: ["image/avif", "image/webp"],
    // Next.js 16 only serves listed qualities (others round to 75).
    qualities: [75, 85, 90],
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
