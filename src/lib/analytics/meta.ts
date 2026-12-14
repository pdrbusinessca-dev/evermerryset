/**
 * Shared Meta event contract.
 *
 * Browser Pixel only (owner, 13 Dec 2026). The Conversions API code stays in
 * the project but is OFF unless separately authorized (META_CAPI_ENABLED=true
 * on the server and NEXT_PUBLIC_META_CAPI=enabled in the browser).
 * Purchase is never sent from this site: it happens on Shopify's checkout and
 * is sent by the Shopify custom pixel in docs/shopify-custom-pixel-meta.js.
 */
export const BROWSER_EVENTS = ["PageView", "ViewContent", "AddToCart", "InitiateCheckout"] as const;
export type BrowserEvent = (typeof BROWSER_EVENTS)[number];
export type MetaEventName = BrowserEvent | "AddPaymentInfo" | "Purchase";

/**
 * EverMerry's Meta Pixel (dataset) ID. Public by design; not a credential.
 * 2312667409577361 since 13 Dec 2026, owned by EverMerry's Business Manager 139859571759645
 * (confirmed by the owner). The previous ID is retired:
 * see docs/META_SETUP.md.
 */
export const DEFAULT_META_PIXEL_ID = "2312667409577361";

/**
 * The Pixel ID in use. NEXT_PUBLIC_META_PIXEL_ID overrides the default; an empty
 * value turns the Pixel off (the static preview build does this).
 */
export const metaPixelId: string | null = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? DEFAULT_META_PIXEL_ID) || null;

/** Browser → Conversions API relay: only when separately authorized. */
export const capiRelayEnabled = process.env.NEXT_PUBLIC_META_CAPI === "enabled";

/**
 * Who sends InitiateCheckout. "shopify" (default since 13 Dec 2026): the
 * checkout events come from Shopify's checkout (Shopify's Meta integration or
 * the custom pixel in docs/shopify-custom-pixel-meta.js), so the site stays silent (never both).
 * "site": this site sends it when Shopify has created the checkout (only if
 * Shopify's own Meta data sharing is switched off).
 */
export const checkoutEventsBy: "site" | "shopify" = process.env.NEXT_PUBLIC_META_CHECKOUT_EVENTS === "site" ? "site" : "shopify";

/** "Premium Christmas Tree, 6 ft"; single-variant products ("Default" locally, "Default Title" in Shopify) show just the product. */
export const metaContentName = (productTitle: string, variantTitle: string) =>
  /^Default( Title)?$/.test(variantTitle) || !variantTitle ? productTitle : `${productTitle}, ${variantTitle}`;

/** Shopify variant/product IDs as Meta content IDs: the numeric part of the GID, used everywhere (site and Shopify pixel). */
export const metaContentId = (id: string) => id.replace(/^gid:\/\/shopify\/[A-Za-z]+\//, "");

export type MetaContent = { id: string; quantity: number; item_price: number };

export type MetaEventData = {
  value?: number;
  contentIds?: string[];
  contentName?: string;
  contents?: MetaContent[];
  productIds?: string[];
  numItems?: number;
};

export type MetaEventPayload = MetaEventData & { name: BrowserEvent; eventId: string; url: string };
