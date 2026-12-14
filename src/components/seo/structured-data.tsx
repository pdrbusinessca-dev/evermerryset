import type { Product } from "@/lib/commerce/types";
import type { RatingSummary } from "@/lib/reviews/types";
import { business, phoneHref, site } from "@/config/site";
import { sizeName } from "@/lib/commerce/sizes";

const abs = (path: string) => new URL(path, site.url).toString();

/**
 * JSON-LD for the product page. Built only from live catalog data:
 * prices and availability come from the commerce provider (Shopify in production).
 * aggregateRating only from EverMerry's OWN reviews (its store or review app).
 * Reviews republished from other sites are never marked up:
 * search engines do not allow ratings aggregated from other websites.
 * The postal address is omitted until the owner confirms it (see docs/OWNER_DECISIONS.md).
 */
export function ProductStructuredData({ tree, ownRating }: { tree: Product; ownRating: RatingSummary }) {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: site.name,
      url: site.url,
      logo: abs("/images/brand/evermerry-canada-logo-transparent.png"),
      telephone: phoneHref.replace("tel:", ""),
      contactPoint: { "@type": "ContactPoint", telephone: business.phone, contactType: "customer service", areaServed: "CA", availableLanguage: "en" },
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: tree.title,
      description: 'Artificial Christmas tree with its stand and an instruction manual, in Standard 6 ft (72") and Large 7 ft (84").',
      brand: { "@type": "Brand", name: site.name },
      image: tree.images.slice(0, 4).map((i) => abs(i.src)),
      url: abs("/#offer"),
      ...(ownRating && ownRating.count > 0
        ? { aggregateRating: { "@type": "AggregateRating", ratingValue: ownRating.average.toFixed(1), reviewCount: ownRating.count, bestRating: 5, worstRating: 1 } }
        : {}),
      offers: tree.variants.map((v) => ({
        "@type": "Offer",
        sku: v.id,
        name: `${tree.title}, ${sizeName(v.title)}`,
        price: (v.price.amountCents / 100).toFixed(2),
        priceCurrency: v.price.currency,
        availability: v.availableForSale ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: abs("/#offer"),
        seller: { "@type": "Organization", name: site.name },
      })),
    },
  ];
  return (
    <script
      type="application/ld+json"
      data-testid="structured-data"
      // JSON-LD; "<" escaped so text can never close the script element.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
