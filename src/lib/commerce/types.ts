/**
 * Provider-agnostic commerce types. UI components depend only on these,
 * never on Shopify response shapes, so the backend can be swapped.
 */
export type Money = { amountCents: number; currency: "CAD" };

export type ProductKind = "tree" | "accessory";

export type ProductImage = { src: string; alt: string; width: number; height: number };

export type ProductOption = { name: string; values: string[] };

export type Variant = {
  /** Local id in development; Shopify ProductVariant GID when connected. */
  id: string;
  title: string;
  selectedOptions: { name: string; value: string }[];
  price: Money;
  availableForSale: boolean;
  /** Size-specific specifications, shown before the product-level ones. */
  specs?: Spec[];
};

/**
 * A specification row.
 * - `value: null`: unknown, not yet provided.
 * - `status: "unverified"`: taken from supplier product images; shown with a
 *   visible "awaiting confirmation" marker until the owner confirms it.
 */
export type Spec = { label: string; value: string | null; status?: "confirmed" | "unverified"; source?: string };

/**
 * Customer-facing pages show only confirmed figures. Unverified (supplier-image)
 * and missing figures stay in the data for the owner, but are not published.
 */
export const publishable = (s: Spec | undefined): s is Spec => Boolean(s && s.value !== null && s.status !== "unverified");

export type Product = {
  handle: string;
  /** Shopify Product GID when connected (used for Meta content_ids). */
  id: string;
  kind: ProductKind;
  title: string;
  description: string | null;
  options: ProductOption[];
  variants: Variant[];
  images: ProductImage[];
  specs: Spec[];
  /**
   * Supplier availability not yet verified: the product is shown with an
   * "Awaiting confirmation" label instead of as a confirmed product.
   */
  pendingConfirmation?: boolean;
  /** Genuine review average and count from a review integration; absent or null when none. */
  rating?: { average: number; count: number } | null;
  availableForSale: boolean;
};

export type CartLineInput = { variantId: string; quantity: number };

/** One Shopify cart line, with Shopify's own prices (never computed by the site). */
export type ShopifyCartLine = {
  id: string;
  variantId: string;
  quantity: number;
  variantTitle: string;
  productId: string;
  productHandle: string;
  productTitle: string;
  unitPriceCents: number;
  lineTotalCents: number;
  discountCents: number;
  available: boolean;
  image: ProductImage | null;
};

export type ShopifyCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  /** Before cart-level discounts, shipping and taxes (Shopify's cost.subtotalAmount). */
  subtotal: Money;
  /** Shopify's cost.totalAmount (after discounts; shipping and taxes are added at checkout). */
  total: Money;
  discountCents: number;
  lines: ShopifyCartLine[];
  /** Codes sent with the cart and whether Shopify accepted each one. */
  discountCodes: { code: string; applicable: boolean }[];
  attributes: Record<string, string>;
};

export type CheckoutAttributes = Record<string, string>;

export interface CommerceProvider {
  readonly name: "local" | "shopify";
  getProducts(): Promise<Product[]>;
  getProduct(handle: string): Promise<Product | null>;
  /** Payment options the real checkout offers. Nothing is shown that this does not confirm. */
  getCheckoutOptions(): Promise<{ shopPay: boolean }>;
}

/** Variant whose options match `selected` (falls back to the first variant). */
export function variantFor(p: Product, selected: Record<string, string>): Variant {
  return p.variants.find((v) => v.selectedOptions.every((o) => selected[o.name] === o.value)) ?? p.variants[0];
}

/** Variant specs first, then the product-level ones. */
export function specsFor(p: Product, v: Variant): Spec[] {
  return [...(v.specs ?? []), ...p.specs];
}

export function minPrice(p: Product): Money {
  return p.variants.reduce((min, v) => (v.price.amountCents < min.amountCents ? v.price : min), p.variants[0].price);
}
