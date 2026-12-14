// Stale cart prices (14 Dec 2026): a cart saved before the price change must show today's prices.
// Run: node --experimental-strip-types tests/stale_cart_check.mjs
// Part 2 also needs SHOPIFY_STORE_DOMAIN, SHOPIFY_API_VERSION, SHOPIFY_STOREFRONT_ACCESS_TOKEN (never printed).
import { isStaleLine, hasStaleLines, currentLineAmounts, currentSubtotalCents } from "../src/lib/commerce/cart-pricing.ts";

let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); if (!cond) fails++; };
// A line as Shopify returns it: the saved price (cost) and the variant's current price.
const line = (saved, current, quantity) => ({ quantity, cost: { amountPerQuantity: { amount: saved } }, merchandise: { price: { amount: current } } });

// 1. Carts saved before the price update.
const old7 = line("83.9", "47.9", 1);
ok(isStaleLine(old7), "7 ft saved at $83.90 is detected as an old price");
ok(currentLineAmounts(old7).unitPriceCents === 4790, "7 ft shows the current $47.90");
ok(currentLineAmounts(line("83.9", "47.9", 2)).lineTotalCents === 9580, "7 ft × 2 = $95.80");
const old6 = line("67.9", "43.9", 1);
ok(isStaleLine(old6) && currentLineAmounts(old6).unitPriceCents === 4390, "6 ft saved at $67.90 shows the current $43.90");
ok(currentLineAmounts(line("67.9", "43.9", 2)).lineTotalCents === 8780, "6 ft × 2 = $87.80");
const acc = [line("16.9", "16.9", 1), line("14.9", "14.9", 1), line("9.9", "9.9", 1)];
ok(!hasStaleLines(acc), "accessories at $16.90, $14.90 and $9.90 are unchanged and current");
const mixed = [line("83.9", "47.9", 2), line("67.9", "43.9", 1), ...acc];
ok(hasStaleLines(mixed) && currentSubtotalCents(mixed) === 9580 + 4390 + 1690 + 1490 + 990, "old mixed cart: subtotal $181.40 at current prices (before taxes)");
ok(!hasStaleLines([line("47.9", "47.9", 1), line("43.9", "43.9", 3)]), "a current cart is left as it is");

// 2. What Shopify checkout receives: a real cart priced by Shopify now (no order is placed).
const { SHOPIFY_STORE_DOMAIN: domain, SHOPIFY_API_VERSION: version, SHOPIFY_STOREFRONT_ACCESS_TOKEN: token } = process.env;
if (!domain || !token) {
  console.log("SKIP Shopify part: Storefront credentials not set");
} else {
  const T6 = "gid://shopify/ProductVariant/69728074498272", T7 = "gid://shopify/ProductVariant/69728074531040";
  const q = `mutation($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { checkoutUrl cost { subtotalAmount { amount } }
    lines(first: 10) { nodes { quantity cost { amountPerQuantity { amount } } merchandise { ... on ProductVariant { id price { amount } } } } } } userErrors { message } } }`;
  const res = await fetch(`https://${domain}/api/${version}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token },
    body: JSON.stringify({ query: q, variables: { lines: [{ merchandiseId: T7, quantity: 2 }, { merchandiseId: T6, quantity: 1 }] } }),
  }).then((r) => r.json());
  const cart = res.data?.cartCreate?.cart;
  const byId = Object.fromEntries((cart?.lines.nodes ?? []).map((l) => [l.merchandise.id, l]));
  ok(byId[T7]?.merchandise.price.amount === "47.9" && byId[T7]?.cost.amountPerQuantity.amount === "47.9", "Shopify 7 ft variant: $47.90");
  ok(byId[T6]?.merchandise.price.amount === "43.9" && byId[T6]?.cost.amountPerQuantity.amount === "43.9", "Shopify 6 ft variant: $43.90");
  ok(cart?.cost.subtotalAmount.amount === "139.7", "checkout cart subtotal 2 × $47.90 + $43.90 = $139.70, before taxes");
  ok(!hasStaleLines(cart?.lines.nodes ?? [{}]), "a cart Shopify prices now has no old prices");
  ok(/\/cart\/c\/|\/checkouts\//.test(cart?.checkoutUrl ?? ""), "checkout URL issued by Shopify");
}
console.log(`${fails} failures`);
process.exit(fails ? 1 : 0);
