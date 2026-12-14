
## Conversion update (13 Dec 2026): items that need Shopify or the owner

- [ ] **MERRY5 first-order discount.** Create it in Shopify Admin → Discounts: code `MERRY5`, 5% off the order,
      eligibility "customers with no previous orders" (or one use per customer), then test it once at the real checkout.
      Only then set `NEXT_PUBLIC_FIRST_ORDER_OFFER=verified` in the hosting environment and redeploy. Until then the
      exit-intent popup is not rendered at all. The cart's code field sends any code to Shopify, which decides whether
      it applies; a rejected code is reported to the customer, who can continue without it.
- [ ] **Shopify abandoned-checkout emails.** Settings → Notifications → Customer notifications → Abandoned checkout.
      Turn on automatic sending (Shopify sends only to customers who entered an email at checkout and, for marketing
      content, respects their consent). Nothing in this site sends recovery messages.
- [ ] **Variant IDs and prices.** Once the Storefront token is set, confirm the 6 ft ($67.90) and 7 ft ($83.90) variants and the
      three accessories come from Shopify (the site then uses their real IDs, prices and availability automatically).
- [ ] **Policy blanks still marked "To be confirmed"** (customer-visible): returns (return window, condition, who pays return
      shipping, refund method and timing, non-returnable items), cancellation (window, refund method and timing),
      purchase terms (payment methods, tax treatment, when an order is accepted), privacy (retention periods, delivery
      providers). The legal business name, effective date, processing time, delivery areas and tracking are now simply
      omitted until confirmed.
- [ ] **Hero banner artwork** prints the old 2–4 / 2–6 day estimates; replace it (delivery policy changed 13 Dec 2026).
- [ ] **Outside-Toronto postal codes** (`src/config/delivery-zones.ts`): the list is still a proposal; confirm or replace it.
- [x] **Meta Pixel 2312667409577361** (replaced 1115279791559820 on 13 Dec 2026), owned by EverMerry's Business Manager
      "Christopher Lochan" (139859571759645), confirmed by the owner on 13 Dec 2026.
- [ ] After launch: verify evermerry.ca in that Business Manager and check every event in Events Manager → Test events
      on the live site (docs/META_SETUP.md). Shopify's Facebook & Instagram app sends
      InitiateCheckout and Purchase; do not also install the custom pixel. Conversions API stays off unless authorized.
- [ ] **Go live on https://evermerry.ca** (docs/DOMAIN_SETUP.md): create the production deployment on a Node.js host,
      add evermerry.ca (primary) and www (redirect) to that one project, then at GoDaddy replace the two parking A records
      and the www CNAME with the values the host shows. Confirm HTTPS and run the domain checks against the live site.

## Shopify integration (13 Dec 2026)

- [x] Facebook & Instagram app's Data sharing now points to dataset 2312667409577361 (was "TRC Pixel" 1372536940939190).
- [ ] Add product photos in Shopify (drag the files in docs or the site's public/images into each product): checkout
      currently shows placeholder thumbnails. The website already shows its own photos.
- [ ] Shipping weights are blank: check that the Canada Standard / Express rates and Local delivery don't depend on weight.
- [x] Red Velvet Christmas Tree Skirt created in Shopify (CAD 9.90, product 15798188277984, variant 69728954712288).
- [ ] Ornament set and star topper still have no photo in Shopify (checkout shows a placeholder thumbnail for them); the skirt has one.
- [ ] Set the production environment variables listed in docs/SHOPIFY_SETUP.md (private Storefront token).
- [ ] Optional: place one test order with Shopify Payments test mode or a 100%-off test code, then refund/cancel,
      to see the Purchase event and order flow end to end (not done: payment settings were not changed).
