# Shopify connection guide (hosted checkout)

## Status (13 Dec 2026): connected and verified against the live store cahsne-1g

- **Headless channel** installed; storefront **"Evermerry Headless"** created (Admin → Headless).
- **Products created** (Active, published only to the Evermerry Headless channel; not on the Online Store, Shop,
  POS, Buy Button, Lovable or Facebook & Instagram channels; inventory not tracked; no weights; no photos yet):

  | Product | Product ID | Variant | Variant ID | Price |
  |---|---|---|---|---|
  | Premium Christmas Tree (`premium-christmas-tree`) | 15798053306592 | 6 ft | 69728074498272 | CAD 43.90 (14 Dec 2026; was 67.90) |
  | | | 7 ft | 69728074531040 | CAD 47.90 (14 Dec 2026; was 83.90) |
  | Christmas Ornament Set (`christmas-ornament-set`) | 15798053765344 | Default | 69728077250784 | CAD 16.90 |
  | Illuminated Christmas Tree Star Topper (`illuminated-christmas-tree-star-topper`) | 15798054486240 | Default | 69728080494816 | CAD 14.90 |
  | Red Velvet Christmas Tree Skirt (`red-velvet-christmas-tree-skirt`) | 15798188277984 | Default | 69728954712288 | CAD 9.90 |

  Tags: all `evermerry`; accessories also `evermerry:accessory` (the site's product query). The skirt was created on
  13 Dec 2026 (owner's price CAD 9.90, red only), with the owner's photo, Active, published only to Evermerry Headless,
  inventory not tracked. The site shows accessories in its own order: ornament set, star topper, tree skirt.
- **Discount MERRY5** created: amount off order, 5%, customer segment "Customers who haven't purchased", one use per
  customer, no end date, no minimum. Verified in Shopify's checkout: $82.80 → −$4.14.
- **Cart**: every add / quantity / remove / discount is a Storefront Cart API call (server actions in
  `src/app/cart/actions.ts`); the cart ID is in an httpOnly cookie (`em_cart`, 10 days). Checkout re-reads the cart,
  checks availability, records ad consent, and redirects to Shopify's `checkoutUrl`.
- **Payments** (read only, unchanged): Shopify Payments active (Shop Pay, Apple Pay, Google Pay, cards), PayPal.
  Test mode was not turned on; no order has been placed.
- **Shipping and taxes** unchanged. Checkout showed HST 13% for Ontario; shipping is chosen at checkout.

### Environment variables for the production host

```
SHOPIFY_STORE_DOMAIN=cahsne-1g.myshopify.com
SHOPIFY_STOREFRONT_PRIVATE_TOKEN=<Headless → Evermerry Headless → Storefront API → Private access token>   # server-only
SHOPIFY_API_VERSION=2026-10
NEXT_PUBLIC_SITE_URL=https://evermerry.ca
```
The public token also works (`SHOPIFY_STOREFRONT_ACCESS_TOKEN`) but the private token is preferred on the server.
Never prefix either with `NEXT_PUBLIC_`, and never commit them.

---


Status: **not connected.** The integration code is written but has not been tested against a live store. Until it is connected, the storefront runs on the local catalog and "Continue to secure checkout" shows "Online checkout is not open yet". No order is created and nothing is charged.

## How it works

1. Products, variants, prices and availability come from the Shopify **Storefront API** (`src/lib/commerce/shopify.ts`), cached for a few minutes.
2. The cart lives in the browser until the customer reviews it on `/cart`.
3. "Continue to secure checkout" calls the server action `beginCheckout` (`src/app/cart/actions.ts`). It runs `cartCreate` with the reviewed lines and redirects to Shopify's `checkoutUrl`.
4. Payment, shipping rates, taxes and the order confirmation email all happen on Shopify. This app never sees card data.
5. `cartGet`, `cartLinesAdd`, `cartLinesUpdate` and `cartLinesRemove` are also implemented if a server-side cart is needed later.

## Steps

1. **Create the store.** Set the store currency to CAD, set the business address, and turn on taxes for Canada.
2. **Install the Headless channel** (Shopify Admin → Settings → Apps and sales channels → Shopify App Store → search "Headless" → Add sales channel). Then Sales channels → Headless → **Create storefront**. Under **Storefront API**, in **Manage API access**, find the **private access token** (preferred, server-only) and the public token. Set them only as environment variables on the server:
   - `SHOPIFY_STORE_DOMAIN=cahsne-1g.myshopify.com`
   - `SHOPIFY_STOREFRONT_PRIVATE_TOKEN=…` (never `NEXT_PUBLIC_`, never committed)
   - or `SHOPIFY_STOREFRONT_ACCESS_TOKEN=…` (public token) if you don't use the private one

   Never paste either token into chat or source files. Installing the Headless channel does not change or publish your Online Store theme.
   - Required scopes: `unauthenticated_read_product_listings`, `unauthenticated_write_checkouts`, `unauthenticated_read_checkouts`, `unauthenticated_read_product_tags`, `unauthenticated_read_metaobjects` (needed for metafields).
3. **Create the products** and make them available to the Headless channel.

   **Official prices.** Checkout charges whatever Shopify holds, so these must be set in Shopify itself:

   | Product (handle) | Option `Size` | Price (CAD) |
   |---|---|---:|
   | Premium Christmas Tree (`premium-christmas-tree`) | `6 ft` | 43.90 |
   | Premium Christmas Tree (`premium-christmas-tree`) | `7 ft` | 47.90 |
   | Christmas Ornament Set (`christmas-ornament-set`) | none (single variant) | 16.90 |
   | Warm White LED String Lights (`warm-white-led-string-lights`) | none (single variant) | 12.90 |
   | Illuminated Christmas Tree Star Topper (`illuminated-star-tree-topper`) | none (single variant) | 14.90 |

   - The tree includes only the artificial tree and its stand. Accessories are separate products and become separate cart lines at their own prices; there is no bundle product or bundle price.
   - Use exactly the option name `Size` and the values `6 ft` / `7 ft` on the tree. The site shows them as "Standard 6 ft" and "Large 7 ft".
   - Variant metafield `evermerry.dimensions` (single-line text) on each tree variant, e.g. `47.2" × 47.2" × 72" (W × D × H)` and `53.1" × 53.1" × 84" (W × D × H)`. It shows under the size choice and on the cart line. Expose it to the Storefront API.
   - **Accessories are not verified.** Create them only once the supplier confirms availability, quantities and specifications. Until then, add the tag `evermerry:pending-confirmation` so the site keeps the "Awaiting confirmation" label.
   - Accessory prices are proposed retail prices. Upload each accessory's photo (the site's copies are in `public/images/accessories/`).
   - **Retire the bundle** and any old `multicolor-christmas-lights` product. Archive any `Complete Christmas Bundle` product, or at least remove it from the Headless channel. Products still tagged `evermerry:bundle` are ignored by the site.
   - Variant IDs are created by Shopify and read automatically through the Storefront API. Nothing needs to be copied into the code.
   - Optional: add per-variant metafields for size-specific specifications. Until then, the 6 ft supplier figures show on the site.

   - Add the tag `evermerry` to every product the site should show.
   - Tag each accessory `evermerry:accessory`. Any other product tagged `evermerry` is treated as the tree, so only the tree should be untagged.
   - Variants such as size or style appear automatically. Option pickers only show when an option has two or more values.
   - Upload real photos with alt text.
4. **Add specification metafields** (Settings → Custom data → Products), namespace `evermerry`, type single-line or multi-line text:
   `height`, `materials`, `construction`, `lighting`, `included_accessories` (shown as "Included"; for the tree: "Artificial tree and stand").
   Expose each one to the Storefront API. Empty fields show "To be confirmed" on the site.
5. **Publish policies in Shopify** (Settings → Policies) using the reviewed text from `/policies/*`, so checkout links to the same terms.
6. **Order confirmation:** review the Shopify order confirmation email template. It is the customer's copy of the purchase. It should include the seller's identity, the items, the totals, and links to the cancellation and returns policies.
7. **Webhook for Meta Purchase:** Settings → Notifications → Webhooks → create `Order payment` (`orders/paid`), format JSON, URL `https://evermerry.ca/api/shopify/webhooks/orders-paid`. Copy the signing secret into `SHOPIFY_WEBHOOK_SECRET`.
8. **Set the environment variables** in the hosting provider (never commit them):
   ```
   SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
   SHOPIFY_STOREFRONT_ACCESS_TOKEN=...
   SHOPIFY_API_VERSION=2026-10   # confirm a currently supported version
   SHOPIFY_WEBHOOK_SECRET=...
   NEXT_PUBLIC_SITE_URL=https://evermerry.ca
   ```
9. **Redeploy**, then test:
   - Product pages show Shopify prices and photos.
   - Changing a variant updates the price.
   - Cart → checkout redirects to Shopify.
   - Shipping and taxes appear on Shopify before payment.
   - Place a test order with Shopify's test payment gateway and confirm the confirmation email arrives.
   - Re-run `python3 tests/e2e.py`. One test expects "not open yet" and will need updating once checkout is live.

## Checkout return

After payment, Shopify shows its own order status page and sends the confirmation email. Shopify's hosted checkout does not reliably send customers back to the storefront, so this app does not show its own "order confirmed" page. That avoids showing a confirmation without a real order.

## Reviews and Shop Pay (Dec 2026)

- **Reviews:** install a Shopify review app that writes Shopify's standard product metafields `reviews.rating` and `reviews.rating_count` (Judge.me, Okendo and Yotpo do; Judge.me has a free plan). Expose both to the Storefront API. The stars, average and count under the title, and the "Customer Reviews" summary, appear only when these hold genuine data. Individual reviews go in `src/content/reviews/evermerry.ts` (or a future fetch from the app's API). Never add reviews by hand, and never show another retailer's reviews as EverMerry's.
- **Shop Pay:** turn it on in Shopify admin → Settings → Payments → Shopify Payments → Shop Pay. The site checks the shop's `paymentSettings.supportedDigitalWallets` through the Storefront API and shows "Checkout securely with Shop Pay." and the Shop Pay badge only when it lists `SHOPIFY_PAY`. Without a connected checkout, no payment line is shown at all.
- **Delivery estimator:** Shopify's shipping zones and rates stay authoritative. Keep them consistent with `src/config/delivery-zones.ts`.


## Retired products
- **Natural Decorative Pine Cones** (`natural-decorative-pine-cones`) is no longer sold as an upsell, because 40 pine cones come with the 6 ft tree (10 Dec 2026). The storefront hides this handle even if it exists in Shopify (`RETIRED_HANDLES` in `src/lib/commerce/shopify.ts`). Nothing was deleted in Shopify: archive the product there yourself if nothing else uses it.
