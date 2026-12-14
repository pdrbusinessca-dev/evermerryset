import "server-only";
import { unstable_rethrow } from "next/navigation";
import { catalog } from "./catalog";
import { shopifyConfigured, shopifyProvider } from "./shopify";
import type { CommerceProvider, Product } from "./types";

/** Local provider: confirmed catalog only. It has no checkout. */
const localProvider: CommerceProvider = {
  name: "local",
  async getProducts() {
    return catalog;
  },
  async getProduct(handle) {
    return catalog.find((p) => p.handle === handle) ?? null;
  },
  // No checkout without Shopify, so no payment method can be promised.
  async getCheckoutOptions() {
    return { shopPay: false };
  },
};

/**
 * Shopify is the source of truth for what can be bought: product and variant
 * IDs, titles, prices and availability. The site's confirmed product facts
 * (dimensions, lighting figures, what's included) fill in only where Shopify
 * has nothing for that product or variant, matched by handle and variant title.
 * Photos: the site's own copies are used when it has them (Shopify's otherwise). A price or availability is never taken from the local catalog.
 */
/** Shopify handles that differ from the site's handle for the same product. */
const HANDLE_ALIASES: Record<string, string> = { "illuminated-christmas-tree-star-topper": "illuminated-star-tree-topper" };
const localHandle = (handle: string) => HANDLE_ALIASES[handle] ?? handle;

/** Accessories always show in the site's order (catalog order); anything unknown follows, by title. */
function sortAccessories(products: Product[]): Product[] {
  const rank = (p: Product) => {
    const i = catalog.findIndex((c) => c.handle === localHandle(p.handle));
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  const trees = products.filter((p) => p.kind !== "accessory");
  const extras = products.filter((p) => p.kind === "accessory").sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title));
  return [...trees, ...extras];
}

export function withSiteFacts(p: Product): Product {
  const local = catalog.find((c) => c.handle === localHandle(p.handle));
  if (!local) return p;
  const shopifySpecs = p.specs.some((s) => s.value !== null);
  return {
    ...p,
    description: p.description ?? local.description,
    // The site's own copies of the owner's photos come first (same pictures, served locally); Shopify's are the fallback.
    images: local.images.length ? local.images : p.images,
    specs: shopifySpecs ? p.specs : local.specs,
    pendingConfirmation: p.pendingConfirmation || local.pendingConfirmation,
    variants: p.variants.map((v) => {
      const lv = local.variants.find((x) => x.title === v.title) ?? (local.variants.length === 1 && p.variants.length === 1 ? local.variants[0] : undefined);
      return v.specs?.length || !lv?.specs ? v : { ...v, specs: lv.specs };
    }),
  };
}

/** A product that can be read about but not bought right now. */
const unavailable = (p: Product): Product => ({ ...p, availableForSale: false, variants: p.variants.map((v) => ({ ...v, availableForSale: false })) });

const shopifyWithFacts: CommerceProvider = {
  name: "shopify",
  // Outside the cached fetch, so a failure is never cached as the catalog.
  async getProducts() {
    try {
      return sortAccessories((await shopifyProvider.getProducts()).map(withSiteFacts));
    } catch (e) {
      unstable_rethrow(e); // Next.js prerender signals are not Shopify failures
      console.error("Shopify catalog unavailable", e);
      return catalog.map(unavailable);
    }
  },
  async getProduct(handle) {
    const p = await shopifyProvider.getProduct(handle);
    return p ? withSiteFacts(p) : null;
  },
  getCheckoutOptions: shopifyProvider.getCheckoutOptions,
};

export const commerce: CommerceProvider = shopifyConfigured ? shopifyWithFacts : localProvider;

/** True only when Shopify credentials are present. No checkout exists otherwise. */
export function isCheckoutEnabled(): boolean {
  return shopifyConfigured;
}

export type * from "./types";
export { minPrice } from "./types";
