# EverMerry audit checklist (Dec 10, 2026)

Source project: Next.js 16 App Router, React 19, Tailwind 4, Motion; commerce
provider (local catalog or Shopify Storefront API); Meta Pixel + CAPI behind
consent; Playwright suite in tests/e2e.py. The static HTML export (zip) is a
build output, not the source.

Routes: / · /cart · /delivery · /faq · /contact · /policies/[slug] (7) ·
/api/meta/events · /api/shopify/webhooks/orders-paid · /dev/reviews-preview (404 in production).

## Done in this pass
- [x] One page header for every inner page (serif evergreen title, one-line introduction, no caps label above)
- [x] Glass surfaces on inner pages: empty cart, order summary, delivery times and facts, FAQ, contact details, policy draft note
- [x] Postal code check also on the Delivery page
- [x] FAQ accordions match the product information accordions (plus/minus capsule)
- [x] Removed the all-caps labels above headings ("The details", "Reviews", "Contact") and caps on definition terms
- [x] Footer: two-column links on phones (was one long column)
- [x] Removed the leftover icon for the retired "Multicolor Christmas Lights"
- [x] Product page order, single tree price, compact total, accessories (previous pass)
- [x] Tearing animation removed; simple scroll-driven rise-in (previous pass)
- [x] Prices: no obsolete prices anywhere (tested on every page)
- [x] Links: every internal link resolves (tested)

## Needs the owner
- [ ] 21 policy facts marked "To be confirmed" (return window, refund method, processing time, shipping fees, delivery areas, tracking, effective date, legal business name…)
- [x] Published address: storage location, see docs/OPERATIONS.md (owner, 14 Dec 2026)
- [ ] Delivery coverage outside Toronto (proposed FSA list)
- [ ] Supplier confirmation of the four accessories; image permissions
- [ ] Is the tree pre-lit? (specs and photos show 350 LEDs; contents say tree and stand)
- [ ] New hero artwork without the "Explore the Complete Bundle" button
- [ ] Shopify connection, review app, Shop Pay
