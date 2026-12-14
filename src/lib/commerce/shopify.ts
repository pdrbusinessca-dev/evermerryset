import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { currentLineAmounts, currentSubtotalCents, hasStaleLines, toCents } from "./cart-pricing";
import type {
  CartLineInput,
  CheckoutAttributes,
  CommerceProvider,
  Product,
  ProductKind,
  ShopifyCart,
} from "./types";

/**
 * Shopify Storefront API client (hosted checkout only).
 * Requires SHOPIFY_STORE_DOMAIN plus SHOPIFY_STOREFRONT_PRIVATE_TOKEN (preferred)
 * or SHOPIFY_STOREFRONT_ACCESS_TOKEN. All requests run on the server; no token
 * is ever sent to the browser.
 *
 * NOT YET TESTED against a live store. See docs/SHOPIFY_SETUP.md.
 */
const domain = process.env.SHOPIFY_STORE_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "");
/** Public Storefront token (Headless channel). */
const publicToken = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
/** Private Storefront token (Headless channel). Server-only; preferred when set. Never NEXT_PUBLIC_. */
const privateToken = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN;
const apiVersion = process.env.SHOPIFY_API_VERSION ?? "2026-10";
/**
 * Test-only: point the client at a local Storefront API stand-in (tests/shopify_mock.py).
 * Never set in production; production always talks to https://<SHOPIFY_STORE_DOMAIN>.
 */
const apiOrigin = process.env.SHOPIFY_API_ORIGIN_FOR_TESTS || `https://${domain}`;
/**
 * Which Shopify products the site sells. Default: products tagged "evermerry".
 * Once the live catalog is known, set SHOPIFY_PRODUCT_QUERY to the exact handles,
 * e.g. "handle:premium-christmas-tree OR handle:christmas-ornament-set", so nothing
 * in the store has to be retagged. Accessories are the products listed in
 * SHOPIFY_ACCESSORY_HANDLES (comma-separated) or tagged "evermerry:accessory".
 */
const productQuery = process.env.SHOPIFY_PRODUCT_QUERY || "tag:evermerry";
const accessoryHandles = new Set((process.env.SHOPIFY_ACCESSORY_HANDLES ?? "").split(",").map((h) => h.trim()).filter(Boolean));

export const shopifyConfigured = Boolean(domain && (privateToken || publicToken));

async function storefront<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  if (!shopifyConfigured) throw new Error("Shopify is not configured.");
  const res = await fetch(`${apiOrigin}/api/${apiVersion}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(privateToken ? { "Shopify-Storefront-Private-Token": privateToken } : { "X-Shopify-Storefront-Access-Token": publicToken! }),
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shopify request failed: ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
  return json.data as T;
}


/* ---------- Products ---------- */

const PRODUCT_FIELDS = `
  id handle title description availableForSale tags
  options { name optionValues { name } }
  images(first: 10) { nodes { url altText width height } }
  variants(first: 50) { nodes {
    id title availableForSale
    selectedOptions { name value }
    price { amount currencyCode }
    dimensions: metafield(namespace: "evermerry", key: "dimensions") { value }
  } }
  specs: metafields(identifiers: [
    {namespace: "evermerry", key: "height"},
    {namespace: "evermerry", key: "materials"},
    {namespace: "evermerry", key: "construction"},
    {namespace: "evermerry", key: "lighting"},
    {namespace: "evermerry", key: "included_accessories"}
  ]) { key value }
  rating: metafield(namespace: "reviews", key: "rating") { value }
  ratingCount: metafield(namespace: "reviews", key: "rating_count") { value }
`;

type RawProduct = {
  id: string;
  handle: string;
  title: string;
  description: string;
  availableForSale: boolean;
  tags: string[];
  options: { name: string; optionValues: { name: string }[] }[];
  images: { nodes: { url: string; altText: string | null; width: number; height: number }[] };
  variants: {
    nodes: {
      id: string;
      title: string;
      availableForSale: boolean;
      selectedOptions: { name: string; value: string }[];
      price: { amount: string; currencyCode: string };
      dimensions: { value: string } | null;
    }[];
  };
  specs: ({ key: string; value: string } | null)[];
  rating: { value: string } | null;
  ratingCount: { value: string } | null;
};

/**
 * Shopify's standard review metafields, filled by review apps (Judge.me,
 * Okendo, Yotpo…): `reviews.rating` is JSON {value, scale_min, scale_max}.
 * Returns null unless both a rating and a positive count are present.
 */
function ratingFrom(p: RawProduct): Product["rating"] {
  try {
    const r = p.rating && JSON.parse(p.rating.value);
    const count = p.ratingCount ? parseInt(p.ratingCount.value, 10) : 0;
    const value = r ? parseFloat(r.value) : NaN;
    const max = r ? parseFloat(r.scale_max) || 5 : 5;
    if (!count || !Number.isFinite(value)) return null;
    return { average: Math.round((value / max) * 5 * 10) / 10, count };
  } catch {
    return null;
  }
}

const SPEC_LABELS: Record<string, string> = {
  height: "Height",
  materials: "Materials",
  construction: "Construction",
  lighting: "Lighting",
  included_accessories: "Included",
};

/**
 * Products no longer offered on EverMerry. Hidden from the storefront even if
 * they still exist (or are tagged as accessories) in Shopify: nothing is deleted there.
 * Pine cones and LED string lights come with the tree, so they are not sold as upsells (owner, 10 and 13 Dec 2026).
 */
const RETIRED_HANDLES = new Set(["natural-decorative-pine-cones", "warm-white-led-string-lights", "multicolor-christmas-lights"]);

function kindOf(handle: string, tags: string[]): ProductKind {
  if (accessoryHandles.has(handle) || tags.includes("evermerry:accessory")) return "accessory";
  return "tree";
}

function mapProduct(p: RawProduct): Product {
  const meta = new Map(p.specs.filter(Boolean).map((m) => [m!.key, m!.value]));
  return {
    handle: p.handle,
    id: p.id,
    kind: kindOf(p.handle, p.tags),
    title: p.title,
    description: p.description || null,
    // Shopify returns a single "Title" option for products without variants.
    options: p.options
      .filter((o) => o.optionValues.length > 1)
      .map((o) => ({ name: o.name, values: o.optionValues.map((v) => v.name) })),
    variants: p.variants.nodes.map((v) => ({
      id: v.id,
      title: v.title,
      availableForSale: v.availableForSale,
      selectedOptions: v.selectedOptions,
      price: { amountCents: toCents(v.price.amount), currency: "CAD" },
      specs: v.dimensions?.value ? [{ label: "Dimensions", value: v.dimensions.value, status: "confirmed" as const }] : undefined,
    })),
    images: p.images.nodes.map((i) => ({
      src: i.url,
      alt: i.altText ?? p.title,
      width: i.width,
      height: i.height,
    })),
    specs: Object.entries(SPEC_LABELS).map(([key, label]) => {
      const value = meta.get(key) ?? null;
      return { label, value, status: value ? ("confirmed" as const) : undefined };
    }),
    pendingConfirmation: p.tags.includes("evermerry:pending-confirmation"),
    rating: ratingFrom(p),
    availableForSale: p.availableForSale,
  };
}

async function fetchProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  const data = await storefront<{ products: { nodes: RawProduct[] } }>(
    `query Products($q: String!) { products(first: 50, query: $q) { nodes { ${PRODUCT_FIELDS} } } }`,
    { q: productQuery },
  );
  // A retired bundle product left tagged in Shopify must never appear as a tree.
  return data.products.nodes.filter((p) => !p.tags.includes("evermerry:bundle") && !RETIRED_HANDLES.has(p.handle)).map(mapProduct);
}

/** Shop Pay counts as available only when the shop's own payment settings list it. */
async function fetchCheckoutOptions() {
  "use cache";
  cacheLife("hours");
  try {
    const data = await storefront<{ shop: { paymentSettings: { supportedDigitalWallets: string[] } } }>(
      `query Payments { shop { paymentSettings { supportedDigitalWallets } } }`,
    );
    return { shopPay: data.shop.paymentSettings.supportedDigitalWallets.includes("SHOPIFY_PAY") };
  } catch {
    return { shopPay: false };
  }
}

export const shopifyProvider: CommerceProvider = {
  name: "shopify",
  getProducts: fetchProducts,
  getCheckoutOptions: fetchCheckoutOptions,
  async getProduct(handle) {
    return (await fetchProducts()).find((p) => p.handle === handle) ?? null;
  },
};

/* ---------- Cart (Storefront Cart API) ---------- */

const CART_FIELDS = `
  id checkoutUrl totalQuantity
  cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } }
  discountCodes { code applicable }
  discountAllocations { discountedAmount { amount } }
  attributes { key value }
  lines(first: 100) { nodes {
    id quantity
    cost { totalAmount { amount } amountPerQuantity { amount } }
    discountAllocations { discountedAmount { amount } }
    merchandise { ... on ProductVariant {
      id title availableForSale
      price { amount }
      image { url altText width height }
      product { id handle title }
    } }
  } }
`;

type RawLine = {
  id: string;
  quantity: number;
  cost: { totalAmount: { amount: string }; amountPerQuantity: { amount: string } };
  discountAllocations?: { discountedAmount: { amount: string } }[];
  merchandise: {
    id: string;
    title: string;
    availableForSale: boolean;
    price: { amount: string };
    image: { url: string; altText: string | null; width: number; height: number } | null;
    product: { id: string; handle: string; title: string };
  };
};
type RawCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: { amount: string }; totalAmount: { amount: string } };
  discountCodes?: { code: string; applicable: boolean }[];
  discountAllocations?: { discountedAmount: { amount: string } }[];
  attributes?: { key: string; value: string | null }[];
  lines: { nodes: RawLine[] };
};
type UserErrors = { userErrors: { message: string; code?: string | null }[]; warnings?: { message: string }[] };

const sumCents = (xs: { discountedAmount: { amount: string } }[] | undefined) => (xs ?? []).reduce((n, d) => n + toCents(d.discountedAmount.amount), 0);

function mapCart(c: RawCart): ShopifyCart {
  // Safety net: if Shopify still has an old saved price for a line, show the variant's current price
  // (what checkout charges) rather than the stale amount. cartGet normally refreshes the cart first.
  const stale = hasStaleLines(c.lines.nodes);
  const lines = c.lines.nodes.map((l) => ({
    id: l.id,
    variantId: l.merchandise.id,
    quantity: l.quantity,
    variantTitle: l.merchandise.title,
    productId: l.merchandise.product.id,
    productHandle: l.merchandise.product.handle,
    productTitle: l.merchandise.product.title,
    ...(stale ? currentLineAmounts(l) : { unitPriceCents: toCents(l.cost.amountPerQuantity.amount), lineTotalCents: toCents(l.cost.totalAmount.amount) }),
    discountCents: sumCents(l.discountAllocations),
    available: l.merchandise.availableForSale,
    image: l.merchandise.image ? { src: l.merchandise.image.url, alt: l.merchandise.image.altText ?? l.merchandise.product.title, width: l.merchandise.image.width, height: l.merchandise.image.height } : null,
  }));
  const lineDiscounts = lines.reduce((n, l) => n + l.discountCents, 0);
  const shopifySubtotal = toCents(c.cost.subtotalAmount.amount);
  const subtotalCents = stale ? currentSubtotalCents(c.lines.nodes) - lineDiscounts : shopifySubtotal;
  return {
    id: c.id,
    checkoutUrl: c.checkoutUrl,
    totalQuantity: c.totalQuantity,
    subtotal: { amountCents: subtotalCents, currency: "CAD" },
    total: { amountCents: toCents(c.cost.totalAmount.amount) + (subtotalCents - shopifySubtotal), currency: "CAD" },
    discountCents: sumCents(c.discountAllocations) + lineDiscounts,
    lines,
    discountCodes: c.discountCodes ?? [],
    attributes: Object.fromEntries((c.attributes ?? []).map((a) => [a.key, a.value ?? ""])),
  };
}

function unwrap(result: { cart: RawCart | null } & UserErrors): ShopifyCart {
  if (result.userErrors.length) throw new Error(result.userErrors.map((e) => e.message).join("; "));
  if (!result.cart) throw new Error("Shopify returned no cart.");
  return mapCart(result.cart);
}

const ERR = "userErrors { message code } warnings { message }";

export async function cartCreate(lines: CartLineInput[], attributes: CheckoutAttributes = {}, discountCodes: string[] = []) {
  const data = await storefront<{ cartCreate: { cart: RawCart | null } & UserErrors }>(
    `mutation($input: CartInput!) { cartCreate(input: $input) { cart { ${CART_FIELDS} } ${ERR} } }`,
    {
      input: {
        lines: lines.map((l) => ({ merchandiseId: l.variantId, quantity: l.quantity })),
        attributes: Object.entries(attributes).map(([key, value]) => ({ key, value })),
        buyerIdentity: { countryCode: "CA" },
        // Shopify validates each code itself; an invalid code is reported back as applicable: false.
        ...(discountCodes.length ? { discountCodes } : {}),
      },
    },
  );
  return unwrap(data.cartCreate);
}

export async function cartGet(cartId: string) {
  const data = await storefront<{ cart: RawCart | null }>(`query($id: ID!) { cart(id: $id) { ${CART_FIELDS} } }`, { id: cartId });
  if (!data.cart) return null;
  // A cart saved before a price change keeps its old line prices until it is modified. Re-saving the same
  // lines and quantities makes Shopify reprice them at the current variant prices (items, sizes, quantities,
  // discount codes and attributes are kept). If that fails, mapCart still shows current prices.
  if (hasStaleLines(data.cart.lines.nodes)) {
    try {
      return await cartLinesUpdate(cartId, data.cart.lines.nodes.map((l) => ({ lineId: l.id, quantity: l.quantity })));
    } catch {
      return mapCart(data.cart);
    }
  }
  return mapCart(data.cart);
}

export async function cartLinesAdd(cartId: string, lines: CartLineInput[]) {
  const data = await storefront<{ cartLinesAdd: { cart: RawCart | null } & UserErrors }>(
    `mutation($cartId: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ${CART_FIELDS} } ${ERR} } }`,
    { cartId, lines: lines.map((l) => ({ merchandiseId: l.variantId, quantity: l.quantity })) },
  );
  return unwrap(data.cartLinesAdd);
}

export async function cartLinesUpdate(cartId: string, lines: { lineId: string; quantity: number }[]) {
  const data = await storefront<{ cartLinesUpdate: { cart: RawCart | null } & UserErrors }>(
    `mutation($cartId: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ${CART_FIELDS} } ${ERR} } }`,
    { cartId, lines: lines.map((l) => ({ id: l.lineId, quantity: l.quantity })) },
  );
  return unwrap(data.cartLinesUpdate);
}

export async function cartLinesRemove(cartId: string, lineIds: string[]) {
  const data = await storefront<{ cartLinesRemove: { cart: RawCart | null } & UserErrors }>(
    `mutation($cartId: ID!, $lineIds: [ID!]!) { cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { ${CART_FIELDS} } ${ERR} } }`,
    { cartId, lineIds },
  );
  return unwrap(data.cartLinesRemove);
}

export async function cartDiscountCodesUpdate(cartId: string, discountCodes: string[]) {
  const data = await storefront<{ cartDiscountCodesUpdate: { cart: RawCart | null } & UserErrors }>(
    `mutation($cartId: ID!, $discountCodes: [String!]!) { cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) { cart { ${CART_FIELDS} } ${ERR} } }`,
    { cartId, discountCodes },
  );
  return unwrap(data.cartDiscountCodesUpdate);
}

export async function cartAttributesUpdate(cartId: string, attributes: CheckoutAttributes) {
  const data = await storefront<{ cartAttributesUpdate: { cart: RawCart | null } & UserErrors }>(
    `mutation($cartId: ID!, $attributes: [AttributeInput!]!) { cartAttributesUpdate(cartId: $cartId, attributes: $attributes) { cart { ${CART_FIELDS} } ${ERR} } }`,
    { cartId, attributes: Object.entries(attributes).map(([key, value]) => ({ key, value })) },
  );
  return unwrap(data.cartAttributesUpdate);
}
