"use client";
/** Small cross-component UI events. */
export const OPEN_CART = "em:open-cart";

export function openCart() {
  window.dispatchEvent(new Event(OPEN_CART));
}
