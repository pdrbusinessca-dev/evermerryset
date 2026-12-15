"use client";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { OPEN_CART } from "@/lib/ui-events";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { useCheckout } from "./use-checkout";
import { CartLineItems, useCartItems } from "./cart-lines";
import { CartUpsell } from "./cart-upsell";

/**
 * Slide-in cart. Opened from the header or after "Add to cart".
 * Modal semantics: focus moves in, Tab is contained, Escape closes, focus returns.
 */
export function CartDrawer() {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const { items, subtotal, count, error, pending } = useCartItems();
  // Straight to Shopify's checkout with this cart (owner, 14 Dec 2026 23:35): no extra review page.
  const { checkout, pending: opening, message } = useCheckout();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onOpen = () => {
      returnFocus.current = document.activeElement as HTMLElement;
      setOpen(true);
    };
    window.addEventListener(OPEN_CART, onOpen);
    return () => window.removeEventListener(OPEN_CART, onOpen);
  }, []);

  useEffect(() => {
    if (!open) {
      returnFocus.current?.focus?.();
      return;
    }
    document.documentElement.style.overflow = "hidden";
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <m.div
            className="absolute inset-0 bg-night/45 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={close}
          />
          <m.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            className="glass absolute inset-y-0 right-0 flex w-full max-w-md flex-col rounded-none border-y-0 border-r-0 [--glass-light-fill:rgb(250_249_245/0.86)] sm:inset-y-2 sm:right-2 sm:rounded-[1.75rem] sm:border-y sm:border-r"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2 id="drawer-title" className="type-h3 text-[1.375rem]">
                Your cart{count > 0 && <span className="font-sans text-base text-muted"> ({count})</span>}
              </h2>
              <button type="button" onClick={close} data-autofocus className="glass glass-hover glass-press min-h-11 rounded-full px-4 text-sm font-semibold">
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-start gap-4 py-8">
                  <p className="text-lg">Your cart is empty.</p>
                  <Link href="/#offer" onClick={close} className="min-h-11 font-semibold underline underline-offset-4">
                    Choose your tree
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  <p className="text-[0.9375rem] font-medium text-pine">You&apos;re one step closer to bringing Christmas home.</p>
                  <CartLineItems compact />
                  <CartUpsell compact />
                </div>
              )}
            </div>
            {items.length > 0 && (
              <div className="border-t border-line px-5 py-4">
                <div className="flex justify-between text-lg">
                  <span>Subtotal</span>
                  <span className="font-semibold">{formatPrice(subtotal)}</span>
                </div>
                <p className="mt-1 text-sm text-muted">Shipping and applicable taxes are calculated at checkout.</p>
                {(message ?? error) && (
                  <p role="alert" className="mt-2 text-sm font-semibold text-holly-dark">
                    {message ?? error}
                  </p>
                )}
                <Button onClick={checkout} disabled={pending || opening} className="mt-4 w-full" data-testid="drawer-checkout">
                  {opening ? "Opening secure checkout…" : "Checkout"}
                </Button>
                <p className="mt-2 text-center text-sm text-muted">Secure checkout powered by Shopify.</p>
              </div>
            )}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
