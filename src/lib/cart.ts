"use client";
import { useEffect, useSyncExternalStore } from "react";
import { createStore } from "./client-store";
import type { CartLineInput, ProductImage } from "./commerce/types";
import { addLines, applyDiscount, getCart, updateLine, type CartView } from "@/app/cart/actions";
import { findVariant, useCatalog } from "@/components/providers/catalog-provider";

/**
 * The cart, in one of two modes:
 * - "shopify" (Shopify configured): a real Shopify cart. Every change is a Storefront Cart API call made by
 *   a server action; lines, prices, discounts and the subtotal shown are Shopify's own.
 * - "local" (no Shopify, e.g. the static preview): lines kept in this browser, priced from the catalog.
 *   There is no checkout in this mode.
 */
export const MAX_QTY = 20;

export type CartLine = {
  /** Shopify CartLine ID in shopify mode; the variant ID in local mode. */
  key: string;
  variantId: string;
  productId: string;
  handle: string;
  productTitle: string;
  variantTitle: string;
  kind: "tree" | "accessory" | null;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  image: ProductImage | null;
  dimensions: string | null;
};
export type CartState = {
  mode: "shopify" | "local";
  /** False until the Shopify cart has been read once. */
  ready: boolean;
  pending: boolean;
  error: string | null;
  lines: CartLine[];
  count: number;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  discountCodes: { code: string; applicable: boolean }[];
};
export type CartActionResult = { ok: boolean; message?: string; rejected?: string };

/* ---------- local mode ---------- */
const local = createStore<CartLineInput[]>("em_cart_v1", []);
const clamp = (n: number) => Math.max(0, Math.min(MAX_QTY, Math.floor(n)));

/* ---------- shopify mode ---------- */
type Remote = { cart: CartView | null; ready: boolean; pending: number; error: string | null };
const INITIAL: Remote = { cart: null, ready: false, pending: 0, error: null };
let remote: Remote = INITIAL;
const listeners = new Set<() => void>();
const emit = (next: Partial<Remote>) => {
  remote = { ...remote, ...next };
  for (const l of listeners) l();
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
let loading: Promise<void> | null = null;
function loadRemote() {
  loading ??= getCart().then((r) => emit(r.ok ? { cart: r.cart, ready: true, error: null } : { ready: true, error: r.message }));
  return loading;
}
/** Runs one cart call with a pending state; the latest cart Shopify returned always wins. */
async function run(call: () => Promise<{ ok: boolean; message?: string; cart?: CartView | null; rejected?: string }>): Promise<CartActionResult> {
  emit({ pending: remote.pending + 1, error: null });
  try {
    const r = await call();
    emit({ pending: remote.pending - 1, ...(r.cart !== undefined ? { cart: r.cart } : {}), ready: true, error: r.ok ? null : (r.message ?? null) });
    return { ok: r.ok, message: r.message, rejected: r.rejected };
  } catch {
    const message = "We couldn't reach the cart. Please check your connection and try again.";
    emit({ pending: remote.pending - 1, error: message });
    return { ok: false, message };
  }
}

let mode: "shopify" | "local" = "local";
/** Set once by the catalog provider from the server's configuration. */
export function setCartMode(m: "shopify" | "local") {
  mode = m;
}

/* ---------- actions (mode-aware) ---------- */

/** Adds lines. Resolves after Shopify has confirmed them (shopify mode) or after they are stored (local mode). */
export async function addToCart(lines: CartLineInput[]): Promise<CartActionResult> {
  if (mode === "shopify") return run(() => addLines(lines));
  let next = local.read();
  for (const { variantId, quantity } of lines) {
    const existing = next.find((l) => l.variantId === variantId);
    next = existing
      ? next.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(l.quantity + quantity) } : l))
      : [...next, { variantId, quantity: clamp(quantity) }];
  }
  local.write(next);
  return { ok: true };
}

/** Sets a line's quantity (0 removes it). `key` is CartLine.key. */
export async function setQuantity(key: string, quantity: number): Promise<CartActionResult> {
  if (mode === "shopify") return run(() => updateLine(key, quantity));
  const q = clamp(quantity);
  const lines = local.read();
  local.write(q === 0 ? lines.filter((l) => l.variantId !== key) : lines.map((l) => (l.variantId === key ? { ...l, quantity: q } : l)));
  return { ok: true };
}

export const removeFromCart = (key: string) => setQuantity(key, 0);

/** Shopify mode only: sends a code (or null to clear) for Shopify to validate. */
export async function applyDiscountCode(code: string | null): Promise<CartActionResult> {
  if (mode !== "shopify") return { ok: false, message: "Discount codes are applied at checkout." };
  return run(() => applyDiscount(code));
}

/** After checkout hands over, the latest Shopify cart (with consent attributes) is what the page shows. */
export function setRemoteCart(cart: CartView | null) {
  emit({ cart });
}

/* ---------- hooks ---------- */

export function useCart(): CartState {
  const { products, checkoutEnabled } = useCatalog();
  // The mode comes from the catalog context (identical on the server and in the browser), never from render order.
  const cartMode: "shopify" | "local" = checkoutEnabled ? "shopify" : "local";
  const localLines = local.useValue();
  const r = useSyncExternalStore(subscribe, () => remote, () => INITIAL);
  useEffect(() => {
    mode = cartMode;
    if (cartMode === "shopify") void loadRemote();
  }, [cartMode]);

  if (cartMode === "shopify") {
    const lines: CartLine[] = (r.cart?.lines ?? []).map((l) => {
      const hit = findVariant(products, l.variantId);
      return {
        key: l.id,
        variantId: l.variantId,
        productId: l.productId,
        handle: l.productHandle,
        productTitle: l.productTitle,
        variantTitle: l.variantTitle,
        kind: hit?.product.kind ?? null,
        quantity: l.quantity,
        unitPriceCents: l.unitPriceCents,
        lineTotalCents: l.lineTotalCents,
        image: l.image ?? hit?.product.images[0] ?? null,
        dimensions: hit?.variant.specs?.find((s) => s.label === "Dimensions")?.value ?? null,
      };
    });
    return {
      mode: cartMode,
      ready: r.ready,
      pending: r.pending > 0,
      error: r.error,
      lines,
      count: r.cart?.totalQuantity ?? 0,
      subtotalCents: r.cart?.subtotalCents ?? 0,
      discountCents: r.cart?.discountCents ?? 0,
      totalCents: r.cart?.totalCents ?? 0,
      discountCodes: r.cart?.discountCodes ?? [],
    };
  }

  const lines: CartLine[] = localLines.flatMap((l) => {
    const hit = findVariant(products, l.variantId);
    if (!hit) return [];
    return [
      {
        key: l.variantId,
        variantId: l.variantId,
        productId: hit.product.id,
        handle: hit.product.handle,
        productTitle: hit.product.title,
        variantTitle: hit.variant.title,
        kind: hit.product.kind,
        quantity: l.quantity,
        unitPriceCents: hit.variant.price.amountCents,
        lineTotalCents: hit.variant.price.amountCents * l.quantity,
        image: hit.product.images[0] ?? null,
        dimensions: hit.variant.specs?.find((s) => s.label === "Dimensions")?.value ?? null,
      },
    ];
  });
  const subtotal = lines.reduce((n, l) => n + l.lineTotalCents, 0);
  return {
    mode: cartMode,
    ready: true,
    pending: false,
    error: null,
    lines,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotalCents: subtotal,
    discountCents: 0,
    totalCents: subtotal,
    discountCodes: [],
  };
}

/** Variant IDs and quantities in the cart (either mode). */
export function useCartLines(): { variantId: string; quantity: number }[] {
  return useCart().lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
}
