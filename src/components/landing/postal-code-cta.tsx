"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/** The postal code checker's anchor (the checker in the purchase section, and on /delivery). */
export const DELIVERY_CHECK_ID = "delivery-check";

/**
 * Opens the postal code checker: scrolls it into view and puts the cursor in
 * the postal code field. On a page without the checker it goes to the one in
 * the purchase section. Works as a plain link without JavaScript.
 */
export function PostalCodeCta({ className, children }: { className?: string; children: ReactNode }) {
  const reduce = usePrefersReducedMotion();
  return (
    <Link
      href={`/#${DELIVERY_CHECK_ID}`}
      className={className}
      data-testid="postal-code-cta"
      onClick={(e) => {
        // The visible checker only (a page kept in the background after navigation keeps its own, hidden).
        const target = [...document.querySelectorAll<HTMLElement>(`[id="${DELIVERY_CHECK_ID}"]`)].find((el) => el.getClientRects().length > 0);
        const input = target?.querySelector<HTMLInputElement>("input[name='postal-code']");
        if (!target || !input) return; // let the link navigate
        e.preventDefault();
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        history.replaceState(null, "", `#${DELIVERY_CHECK_ID}`);
        input.focus({ preventScroll: true });
      }}
    >
      {children}
    </Link>
  );
}
