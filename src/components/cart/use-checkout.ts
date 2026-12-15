"use client";
import { useState, useTransition } from "react";
import { beginCheckout } from "@/app/cart/actions";
import { readConsent } from "@/lib/consent";
import { metaContents, readCookie, trackMeta } from "@/lib/analytics/meta-client";
import { checkoutEventsBy, metaContentId } from "@/lib/analytics/meta";
import { setRemoteCart } from "@/lib/cart";

/**
 * One checkout hand-off for the cart page and the cart drawer: re-reads the Shopify cart, checks stock, records the
 * consent choice, fires InitiateCheckout (with consent) and sends the customer straight to Shopify's checkoutUrl.
 */
export function useCheckout() {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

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
  return { checkout, pending, message, setMessage };
}
