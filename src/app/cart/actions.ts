"use server";
import { cookies } from "next/headers";
import {
  cartAttributesUpdate,
  cartCreate,
  cartDiscountCodesUpdate,
  cartGet,
  cartLinesAdd,
  cartLinesRemove,
  cartLinesUpdate,
  shopifyConfigured,
} from "@/lib/commerce/shopify";
import type { CartLineInput, ShopifyCart, ShopifyCartLine } from "@/lib/commerce/types";

/*
 * The real Shopify cart (Storefront Cart API). Every change goes to Shopify;
 * the browser receives Shopify's own lines, prices and subtotal. The cart ID
 * lives in an httpOnly cookie, so the cart survives reloads and new tabs and
 * no Shopify token or cart ID is exposed to page scripts.
 */

const COOKIE = "em_cart";
const MAX_QTY = 20;
const VARIANT = /^gid:\/\/shopify\/ProductVariant\/\d+$/;
const LINE = /^gid:\/\/shopify\/CartLine\/[A-Za-z0-9-]+(\?cart=[A-Za-z0-9_-]+)?$/;

/** What the browser sees: no cart ID, no checkout URL. */
export type CartView = {
  lines: ShopifyCartLine[];
  totalQuantity: number;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  discountCodes: { code: string; applicable: boolean }[];
};
export type CartResult = { ok: true; cart: CartView | null } | { ok: false; message: string; cart?: CartView | null };

const view = (c: ShopifyCart | null): CartView | null =>
  c
    ? {
        lines: c.lines,
        totalQuantity: c.totalQuantity,
        subtotalCents: c.subtotal.amountCents,
        discountCents: c.discountCents,
        totalCents: c.total.amountCents,
        discountCodes: c.discountCodes,
      }
    : null;

async function cartId(): Promise<string | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  return v && v.startsWith("gid://shopify/Cart/") ? v : null;
}
async function remember(c: ShopifyCart) {
  (await cookies()).set(COOKIE, c.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 10,
  });
}
async function forget() {
  (await cookies()).delete(COOKIE);
}
/** The current Shopify cart, or null (none yet, expired, or already turned into an order). */
async function current(): Promise<ShopifyCart | null> {
  const id = await cartId();
  if (!id) return null;
  const c = await cartGet(id);
  if (!c) await forget();
  return c;
}

const friendly = (err: unknown) => {
  console.error("Shopify cart error", err);
  return "We couldn't update your cart just now. Please try again.";
};
const notConfigured: CartResult = { ok: false, message: "Online ordering is not open yet." };

export async function getCart(): Promise<CartResult> {
  if (!shopifyConfigured) return notConfigured;
  try {
    return { ok: true, cart: view(await current()) };
  } catch (e) {
    return { ok: false, message: friendly(e) };
  }
}

export async function addLines(lines: CartLineInput[]): Promise<CartResult> {
  if (!shopifyConfigured) return notConfigured;
  const clean = (Array.isArray(lines) ? lines : [])
    .filter((l) => typeof l?.variantId === "string" && VARIANT.test(l.variantId))
    .map((l) => ({ variantId: l.variantId, quantity: Math.max(1, Math.min(MAX_QTY, Math.floor(Number(l.quantity)) || 1)) }))
    .slice(0, 10);
  if (!clean.length) return { ok: false, message: "That item can't be added." };
  try {
    const existing = await current();
    // Keep any line at or under the per-item limit.
    const capped = clean.map((l) => {
      const inCart = existing?.lines.find((x) => x.variantId === l.variantId)?.quantity ?? 0;
      return { ...l, quantity: Math.min(l.quantity, Math.max(0, MAX_QTY - inCart)) };
    }).filter((l) => l.quantity > 0);
    if (!capped.length) return { ok: false, message: `You can order up to ${MAX_QTY} of each item.`, cart: view(existing) };
    const c = existing ? await cartLinesAdd(existing.id, capped) : await cartCreate(capped);
    await remember(c);
    // Shopify confirms what it actually added (stock or availability can reduce it).
    const added = capped.every((l) => c.lines.some((x) => x.variantId === l.variantId));
    return added ? { ok: true, cart: view(c) } : { ok: false, message: "Part of your selection is not available right now.", cart: view(c) };
  } catch (e) {
    return { ok: false, message: friendly(e) };
  }
}

export async function updateLine(lineId: string, quantity: number): Promise<CartResult> {
  if (!shopifyConfigured) return notConfigured;
  if (typeof lineId !== "string" || !LINE.test(lineId)) return { ok: false, message: "That item is no longer in your cart." };
  const q = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(quantity)) || 0));
  try {
    const existing = await current();
    if (!existing) return { ok: true, cart: null };
    const c = q === 0 ? await cartLinesRemove(existing.id, [lineId]) : await cartLinesUpdate(existing.id, [{ lineId, quantity: q }]);
    return { ok: true, cart: view(c) };
  } catch (e) {
    return { ok: false, message: friendly(e) };
  }
}

export async function removeLine(lineId: string): Promise<CartResult> {
  return updateLine(lineId, 0);
}

/** Sends a discount code to Shopify (or removes all with null). Shopify decides whether it applies. */
export async function applyDiscount(code: string | null): Promise<CartResult & { rejected?: string }> {
  if (!shopifyConfigured) return notConfigured;
  const clean = typeof code === "string" ? code.trim().toUpperCase().slice(0, 40) : "";
  if (clean && !/^[A-Z0-9_-]{2,40}$/.test(clean)) return { ok: false, message: "Please check the code: letters and numbers only." };
  try {
    const existing = await current();
    if (!existing) return { ok: false, message: "Add an item to your cart first." };
    const c = await cartDiscountCodesUpdate(existing.id, clean ? [clean] : []);
    const sent = c.discountCodes.find((d) => d.code.toUpperCase() === clean);
    if (clean && (!sent || !sent.applicable)) {
      // Not applicable to this cart: take it off again so checkout never carries a dead code.
      const cleared = await cartDiscountCodesUpdate(existing.id, []);
      return { ok: true, cart: view(cleared), rejected: clean };
    }
    return { ok: true, cart: view(c) };
  } catch (e) {
    return { ok: false, message: friendly(e) };
  }
}

export type CheckoutResult =
  | { status: "redirect"; url: string; cart: CartView }
  | { status: "unconfigured" }
  | { status: "empty" }
  | { status: "unavailable"; cart: CartView; titles: string[] }
  | { status: "error"; message: string };

/**
 * Hands the real Shopify cart to Shopify's hosted checkout: re-reads the cart,
 * checks every line is still purchasable, records the advertising-consent
 * choice (for the Purchase pixel on Shopify's thank-you page), and returns
 * Shopify's own checkoutUrl. Discounts already on the cart travel with it.
 * No payment data is handled by this application.
 */
export async function beginCheckout(input: { adConsent: boolean; fbp?: string; fbc?: string }): Promise<CheckoutResult> {
  if (!shopifyConfigured) return { status: "unconfigured" };
  try {
    const c = await current();
    if (!c || c.lines.length === 0) return { status: "empty" };
    const unavailable = c.lines.filter((l) => !l.available);
    if (unavailable.length) return { status: "unavailable", cart: view(c)!, titles: unavailable.map((l) => l.productTitle) };
    const attributes: Record<string, string> = { _em_ad_consent: input?.adConsent ? "granted" : "denied" };
    if (input?.adConsent && input.fbp) attributes._fbp = String(input.fbp).slice(0, 200);
    if (input?.adConsent && input.fbc) attributes._fbc = String(input.fbc).slice(0, 200);
    const updated = await cartAttributesUpdate(c.id, attributes);
    const url = new URL(updated.checkoutUrl);
    if (url.protocol !== "https:") throw new Error("Unexpected checkout URL");
    return { status: "redirect", url: url.toString(), cart: view(updated)! };
  } catch (e) {
    console.error("beginCheckout failed", e);
    return { status: "error", message: "We couldn't start checkout. Please try again." };
  }
}
