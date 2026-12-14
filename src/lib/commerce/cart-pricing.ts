/**
 * Current-price checks for Shopify carts (14 Dec 2026).
 *
 * A Shopify cart keeps each line's cost (`amountPerQuantity`) from when the line was last changed, so a cart
 * created before a price change can still show the old price until it is modified. The variant's own
 * `price` is always current. Checkout already charges the current price; these helpers make the cart page
 * agree with it. No imports, so the logic can be tested on its own (tests/stale_cart_check.mjs).
 */

export const toCents = (amount: string) => Math.round(parseFloat(amount) * 100);

type PricedLine = {
  quantity: number;
  cost: { amountPerQuantity: { amount: string } };
  merchandise: { price: { amount: string } };
};

/** True when Shopify's saved line price no longer matches the variant's current price. */
export const isStaleLine = (l: PricedLine) => toCents(l.cost.amountPerQuantity.amount) !== toCents(l.merchandise.price.amount);

export const hasStaleLines = (lines: PricedLine[]) => lines.some(isStaleLine);

/**
 * Display amounts for a line, always from the variant's current price.
 * Discounts are reported separately (discountAllocations), as before.
 */
export function currentLineAmounts(l: PricedLine) {
  const unitPriceCents = toCents(l.merchandise.price.amount);
  return { unitPriceCents, lineTotalCents: unitPriceCents * l.quantity };
}

/** Cart subtotal at current prices, before discounts, taxes and shipping. */
export const currentSubtotalCents = (lines: PricedLine[]) => lines.reduce((n, l) => n + currentLineAmounts(l).lineTotalCents, 0);
