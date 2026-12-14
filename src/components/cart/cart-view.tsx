"use client";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { beginCheckout } from "@/app/cart/actions";
import { readConsent } from "@/lib/consent";
import { metaContents, readCookie, trackMeta } from "@/lib/analytics/meta-client";
import { checkoutEventsBy, metaContentId } from "@/lib/analytics/meta";
import { applyDiscountCode, setRemoteCart, useCart } from "@/lib/cart";
import { SAVED_CODE_KEY } from "@/lib/discount";
import { formatPrice } from "@/lib/format";
import { outside, toronto } from "@/lib/delivery";
import { deliveryServices } from "@/config/site";
import { Button, ButtonLink } from "@/components/ui/button";
import { CartLineItems } from "./cart-lines";
import { CartUpsell } from "./cart-upsell";

/**
 * Order review before Shopify checkout. With Shopify connected, everything shown
 * (lines, prices, discount, subtotal) is Shopify's own cart; "Continue to
 * Checkout" re-reads that cart and sends the customer to Shopify's hosted checkout.
 * `disclosures` is rendered on the server from confirmed business facts.
 */
export function CartView({ disclosures }: { disclosures: ReactNode }) {
  const cart = useCart();
  const { lines, count, subtotalCents, discountCents, totalCents, discountCodes, mode, pending: cartPending, error: cartError } = cart;
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const codeId = useId();
  const [code, setCode] = useState("");
  const [codeNote, setCodeNote] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const autoApplied = useRef(false);
  const applied = discountCodes.find((d) => d.applicable);

  async function apply(value: string) {
    setCodeNote(null);
    const r = await applyDiscountCode(value.trim() || null);
    if (r.rejected) setCodeNote({ tone: "error", text: `The code ${r.rejected} can't be applied to this order. Check the spelling, or continue without it.` });
    else if (!r.ok && r.message) setCodeNote({ tone: "error", text: r.message });
    else if (value.trim()) {
      setCodeNote({ tone: "ok", text: `Code ${value.trim().toUpperCase()} applied. Shopify shows the final discount at checkout.` });
      try {
        sessionStorage.removeItem(SAVED_CODE_KEY);
      } catch {
        /* nothing saved */
      }
    }
  }

  // A code claimed from the first-order offer is filled in, and applied once the Shopify cart has lines.
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(SAVED_CODE_KEY);
    } catch {
      saved = null;
    }
    if (!saved || autoApplied.current) return;
    setCode(saved);
    if (mode === "shopify" && cart.ready && lines.length > 0 && !applied) {
      autoApplied.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- applying the saved code is the effect's purpose
      void apply(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cart.ready, lines.length]);

  function checkout() {
    setMessage(null);
    const adConsent = Boolean(readConsent()?.advertising);
    start(async () => {
      const result = await beginCheckout({ adConsent, fbp: adConsent ? readCookie("_fbp") : undefined, fbc: adConsent ? readCookie("_fbc") : undefined });
      if (result.status === "redirect") {
        setRemoteCart(result.cart);
        // InitiateCheckout only now: Shopify has the cart and the customer is on the way to its checkout.
        if (checkoutEventsBy === "site") {
          trackMeta("InitiateCheckout", {
            value: result.cart.subtotalCents / 100,
            contentIds: result.cart.lines.map((l) => metaContentId(l.variantId)),
            contentName: result.cart.lines.map((l) => l.productTitle).join(" + "),
            contents: metaContents(result.cart.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, priceCents: l.unitPriceCents }))),
            productIds: result.cart.lines.map((l) => metaContentId(l.productId)),
            numItems: result.cart.totalQuantity,
          });
        }
        // A short pause lets the Pixel request leave before the page changes.
        window.setTimeout(() => window.location.assign(result.url), 300);
      } else if (result.status === "unconfigured") setMessage("Online checkout is not open yet. No order has been placed and you have not been charged.");
      else if (result.status === "empty") setMessage("Your cart is empty.");
      else if (result.status === "unavailable") {
        setRemoteCart(result.cart);
        setMessage(`${result.titles.join(", ")} ${result.titles.length === 1 ? "is" : "are"} no longer available. Please remove ${result.titles.length === 1 ? "it" : "them"} to continue.`);
      } else setMessage(result.message);
    });
  }

  if (mode === "shopify" && !cart.ready) {
    return (
      <p className="text-muted" role="status" data-testid="cart-loading">
        Loading your cart…
      </p>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="glass flex max-w-xl flex-col items-start gap-4 rounded-[1.75rem] p-6 sm:p-8">
        <p className="type-h3 text-[1.375rem]">Your cart is empty.</p>
        <p className="text-muted">Choose the Standard 6 ft or Large 7 ft tree, then add any optional accessories.</p>
        {cartError && <p role="alert" className="text-sm font-semibold text-holly-dark">{cartError}</p>}
        <ButtonLink href="/#offer">Choose your tree</ButtonLink>
      </div>
    );
  }

  const busy = pending || cartPending;
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="flex flex-col gap-7 lg:col-span-7">
        <CartLineItems />
        <CartUpsell />
      </div>

      <aside className="flex flex-col gap-6 lg:col-span-5" aria-labelledby="summary-heading">
        <div className="glass rounded-[1.75rem] p-5 sm:p-6">
          <h2 id="summary-heading" className="type-h3 text-[1.375rem]">
            Order summary
          </h2>
          <dl className="mt-4 flex flex-col gap-2" aria-busy={cartPending || undefined}>
            <div className="flex justify-between">
              <dt>
                Subtotal <span className="text-sm text-muted">({count} {count === 1 ? "item" : "items"})</span>
              </dt>
              <dd className="font-semibold tabular-nums" data-testid="cart-subtotal">
                {formatPrice(subtotalCents)}
              </dd>
            </div>
            {discountCents > 0 && (
              <>
                <div className="flex justify-between text-pine">
                  <dt>Discount{applied ? ` (${applied.code})` : ""}</dt>
                  <dd className="font-semibold tabular-nums" data-testid="cart-discount">
                    −{formatPrice(discountCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>After discount</dt>
                  <dd className="font-semibold tabular-nums" data-testid="cart-total">
                    {formatPrice(totalCents)}
                  </dd>
                </div>
              </>
            )}
          </dl>
          <p className="mt-2 text-sm text-muted" data-testid="cart-charges-note">
            Shipping and applicable taxes are calculated at checkout.
          </p>

          {/* What to expect for delivery. Information only: the delivery option itself is chosen in Shopify's checkout. */}
          <div className="mt-4 rounded-2xl bg-white/55 px-4 py-3 text-sm shadow-[inset_0_0_0_1px_rgb(29_74_58/0.1)]" data-testid="cart-delivery-note">
            <p className="font-semibold text-pine">Delivery</p>
            <ul className="mt-1 flex flex-col gap-1 text-ink">
              {toronto?.sameDay && (
                <li>
                  {toronto.label}: same-day delivery may be available when you order before {deliveryServices.sameDay.cutoffLabel}; later orders are estimated
                  within {toronto.withinDays} calendar days.
                </li>
              )}
              {outside && !outside.sameDay && (
                <li>
                  Surrounding areas: estimated {outside.minDays}–{outside.maxDays} calendar days after purchase.
                </li>
              )}
            </ul>
            <p className="mt-1.5 text-muted">Your delivery option and cost are confirmed at checkout.</p>
          </div>

          <form
            className="mt-4 border-t border-line/70 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (mode === "shopify") void apply(code);
              else setCodeNote({ tone: "error", text: "Discount codes can be used once online ordering opens." });
            }}
          >
            <label htmlFor={codeId} className="text-[0.9375rem] font-semibold text-ink">
              Discount code <span className="font-normal text-muted">(optional)</span>
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id={codeId}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setCodeNote(null);
                }}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={40}
                aria-describedby={`${codeId}-hint`}
                className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-white/80 px-3.5 text-base uppercase tracking-[0.04em] text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pine"
                data-testid="discount-code"
              />
              <button
                type="submit"
                disabled={busy || !code.trim()}
                className="glass glass-hover glass-press min-h-12 shrink-0 rounded-xl px-4 font-semibold text-pine disabled:opacity-50"
                data-testid="discount-apply"
              >
                Apply
              </button>
            </div>
            <p id={`${codeId}-hint`} className="mt-1.5 text-sm text-muted">
              Shopify checks the code. You can also enter it at checkout.
            </p>
            {applied && !codeNote && (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[0.9375rem] text-pine" data-testid="discount-applied">
                Code {applied.code} applied.
                <button type="button" onClick={() => void apply("")} className="min-h-11 underline underline-offset-4" disabled={busy}>
                  Remove code
                </button>
              </p>
            )}
            {codeNote && (
              <p role={codeNote.tone === "error" ? "alert" : "status"} className={`mt-2 text-[0.9375rem] ${codeNote.tone === "error" ? "text-holly-dark" : "text-pine"}`} data-testid={codeNote.tone === "error" ? "discount-rejected" : "discount-applied"}>
                {codeNote.text}
              </p>
            )}
          </form>

          <Button className="mt-5 w-full" onClick={checkout} disabled={busy} aria-describedby="checkout-secure" data-testid="checkout">
            {pending ? "Opening checkout…" : "Continue to Checkout"}
          </Button>
          <p id="checkout-secure" className="mt-2 flex items-center justify-center gap-1.5 text-sm text-muted" data-testid="checkout-secure">
            <svg aria-hidden viewBox="0 0 24 24" className="size-4 fill-none stroke-pine" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
              <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
            </svg>
            Secure checkout powered by Shopify.
          </p>
          {mode === "local" && !message && <p className="mt-3 text-sm text-muted">Online checkout opens when the store goes live.</p>}
          <p role="alert" className="mt-3 text-sm font-semibold text-holly-dark">
            {message ?? cartError}
          </p>
        </div>
        {disclosures}
      </aside>
    </div>
  );
}
