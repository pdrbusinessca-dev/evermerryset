# EverMerry launch checklist

**The store is NOT ready for public launch.** Every item in sections B to G must be resolved first. Any "To be confirmed" marker visible on the site is a launch blocker. To list them, run:
`grep -n "null," src/config/site.ts` and check `src/lib/commerce/catalog.ts` (or the Shopify metafields).

## A. Completed technically
- [x] Mobile-first landing page: announcement bar, header with mobile menu and cart count, hero, product selection (two sizes) with optional accessories, ordering explainer, delivery, FAQ, final call to action, footer with all policy links
- [x] Product pages: gallery with zoom (once photos exist), verified variant options, quantity, add to cart, mobile sticky add-to-cart, delivery estimates, description, specifications, FAQ, add-ons
- [x] Browser cart: add (tree and each accessory as separate lines), change quantity, remove, subtotal
- [x] Order review page with seller, delivery, charges and policy disclosures before checkout
- [x] Shopify Storefront integration code: products, variants, prices, availability, cart create, add, update and remove lines, subtotal, checkoutUrl, redirect (untested live)
- [x] Clean "checkout not open" state. No simulated purchases.
- [x] Draft pages: shipping, returns and refunds, cancellation, product and purchase terms, terms and conditions, privacy, cookies, contact, FAQ, delivery
- [x] Cookie consent: accept, reject, customize, and reopen from the footer. Advertising tracking stays off until accepted.
- [x] Meta Pixel and Conversions API code with shared event IDs. Purchase is sent only from the verified Shopify webhook, and only with consent.
- [x] All 10 supplied product images inspected, organized and integrated (gallery, hero, story, lighting, closing)
- [x] Single-product cinematic sales page, animated cart drawer, sticky mobile purchase bar, and reduced-motion support
- [x] Playwright suite (`tests/e2e.py`): 470 checks passing at 320, 360, 375, 390, 430, 768, 1024 and 1440 px. Covers overflow, touch targets, console errors, axe WCAG 2 A/AA, configuration selection, drawer, cart, sticky bar, pinned story, reduced motion, gallery at 360–1440 px (swipe, thumbnails, arrows, full screen, eager/lazy loading, uncropped frame), hero banner and logo at 320–1440 px and 2×/3× density (whole tree visible, proportions, sharpness, no overlap), consent, mobile menu, internal links, redirects and API guards.

## Hero banner
- [x] Hero artwork price matches the site: "Christmas trees from $67.90 CAD" = 6 ft tree (official prices Dec 2026).
- [ ] **Hero banner delivery text conflicts with the official estimates.** Official: Inside Toronto 2–4, Outside Toronto 2–6 calendar days. The artwork prints "Toronto 2–4" (correct) and "Further Areas in Toronto 2–6" (wrong label: 2–6 is Outside Toronto). Needs revised artwork reading "Outside Toronto".
- [ ] Update `printed` in `src/config/hero-banner.ts` whenever the artwork changes.

## Christmas delivery campaign (10 Dec 2026)
- [ ] **Free Toronto delivery must be free at checkout:** set Shopify's standard rate for Toronto addresses to $0 before the campaign goes live. The site now says "Free delivery across Toronto" in the announcement bar, campaign, checker, delivery page, FAQ, shipping policy and meta description.
- [ ] **Same-day express, how to order it:** the site says it "may be available" before 12 PM on business days, subject to address eligibility, availability and order confirmation. There is no express option or price at checkout yet, and no list of eligible areas (`deliveryServices.express.eligibleFsas` is null, so every Toronto code gets the conditional wording). Decide how customers request it and confirm it (checkout rate, phone call or order note) and whether it costs extra.
- [ ] **"As little as 2 calendar days in selected Toronto areas":** these areas are not defined in the checker. Define them if you want the checker to show it per postal code.
- [ ] **Review licence:** the 10 Dec 2026 authorization text is marked "prepared for Aosom Canada's review and formal approval". Get the signed, dated version.

## Reviews
- [ ] Aosom review import blocked: written permission, product-match confirmation and legal review needed (see `docs/REVIEWS_IMPORT.md`)
- [ ] Pricing check: Aosom lists the 6 ft item at $147.99 CAD (Dec 2026); EverMerry sells it at $67.90. Confirm sourcing costs and margins.

## B. Requires Shopify connection (docs/SHOPIFY_SETUP.md)
- [ ] Create the Size variants with the official prices (tree 6 ft $67.90 / 7 ft $83.90) and the three accessory products (ornament set $16.90, warm white LED string lights $12.90 and star topper $14.90; the pine cone upsell is retired). Archive the old Complete Christmas Bundle product. Checkout charges Shopify's prices, not the site's.
- [ ] Store created (CAD, Canadian taxes, business address)
- [ ] Headless channel and Storefront token set in the hosting environment
- [ ] Products tagged and specification metafields filled
- [ ] Shipping rates configured
- [ ] Test order completed end to end with the Shopify test gateway
- [ ] Policies published in Shopify settings
- [ ] Order confirmation email reviewed
- [ ] `orders/paid` webhook and `SHOPIFY_WEBHOOK_SECRET` set

## C. Requires business owner information (`src/config/site.ts`)
- [ ] Legal business name
- [ ] Business address
- [ ] Support email
- [ ] Telephone
- [ ] Support hours
- [ ] Privacy contact
- [ ] Confirm the figures shown in the supplier images for the 6 ft tree: 350 LED, dual colour, 11 settings, remote, 1,078 tips, 40 pine cones (now confirmed by the owner) (shown as "awaiting confirmation")
- [ ] **Confirm the three accessories with the supplier** (Christmas Ornament Set, Warm White LED String Lights, Illuminated Christmas Tree Star Topper): availability, that the product matches its photo, piece count, size, power source and compatibility with the tree. Prices are proposed retail; each card shows "Awaiting confirmation" until then
- [ ] Written permission to use the four accessory photos (they look like marketplace images)
- [ ] **Is the tree pre-lit?** The owner says it includes only the tree and its stand, but the supplier images, gallery photos and the "Lights you control" section show 350 built-in LEDs, a remote and 40 pine cones. Decide which is true; if it is not pre-lit, those photos and specs must be replaced
- [ ] Provide the 7 ft tree's lighting and branch figures (shown as "To be confirmed")
- [ ] Photos of the 7 ft tree (the gallery currently shows the 6 ft tree for both sizes)
- [ ] Product specifications not yet provided: materials, construction and setup, power, included accessories
- [ ] Product descriptions
- [ ] Variants and stock levels
- [ ] Processing time
- [x] Shipping origin: Mississauga storage location (docs/OPERATIONS.md)
- [ ] Delivery areas
- [ ] Shipping fees
- [ ] Carriers
- [ ] Tracking
- [ ] Failed-delivery procedure
- [ ] Whether listed prices include tax
- [ ] Accepted payment methods
- [ ] Return window
- [ ] Return condition requirements
- [ ] Who pays return shipping
- [ ] Refund method
- [ ] Refund timing
- [ ] Non-returnable items, if any
- [ ] Cancellation window
- [ ] When an order is accepted
- [ ] Data retention periods
- [ ] Policy effective date

## D. Requires legal review
- [ ] All policy drafts in `src/components/content/policies.tsx`
- [ ] Whether the Ontario Consumer Protection Act, 2023 is in force at launch. The drafts follow the 2002 Act's internet-agreement rules (ss. 37–40).
- [ ] Pre-purchase disclosures on `/cart`, and the Shopify confirmation email as the customer's copy of the agreement
- [ ] Privacy policy under PIPEDA, plus any provincial privacy law for customers outside Ontario (e.g. Quebec)
- [ ] Cookie consent approach for Meta tracking
- [ ] Pricing and advertising wording under the Competition Act (announcement bar, "Trees from $67.90", hero artwork, ad copy)
- [ ] CASL before any marketing email or newsletter (none implemented)

## E. Requires Meta configuration (docs/META_SETUP.md)
- [ ] Pixel ID and Conversions API token set
- [ ] Domain verified
- [ ] Test events show deduplication
- [ ] Single Purchase source confirmed (watch for the Shopify Meta channel)
- [ ] Test event code removed

## F. Requires product photography
- [x] Product photography supplied (10 images, see `docs/PHOTOGRAPHY_BRIEF.md`)
- [x] Logo and hero banner integrated
- [ ] Confirm the hero banner shows the actual tree sold (styled with ornaments and decor, disclosed on the page). If it is AI-generated or retouched, check it still represents the real product before using it in Meta ads.
- [ ] Written permission to use the supplier images on the site and in Meta ads
- [ ] Higher-resolution originals (at least 2000 px) for desktop and ads
- [x] **Approved hero banners v3** (10 Dec 2026): desktop `evermerry-hero-desktop-v3.png` (1671×941) and mobile `evermerry-hero-mobile-v3.png` (941×1672), exact files. Earlier banners archived in `assets/originals/retired-hero/`. One CTA, "Order Your Christmas Tree Today", links to `#offer`.
- [ ] **® after EverMerry in the banner:** use ® only if EverMerry is a registered trademark; otherwise use ™ or no mark.
- [ ] Meta ad crops (1:1 and 9:16)
- [ ] Hero lifestyle photo
- [ ] Ad creative that matches the actual products shown on the site

## G. Requires operational verification
- [ ] Deployed to evermerry.ca over HTTPS, with `NEXT_PUBLIC_SITE_URL` set
- [ ] Real orders can be fulfilled within the stated delivery estimates
- [ ] Support inbox monitored
- [ ] Refund and cancellation process rehearsed
- [ ] `tests/e2e.py` re-run against production after Shopify is live
- [ ] Lighthouse or Core Web Vitals check on mobile once real images are in

## Added Dec 2026 (contact, delivery check, reviews, Shop Pay)

- [x] **Published address** is the storage location (owner, 14 Dec 2026), see docs/OPERATIONS.md
- [ ] Legal business name (still shown as "to be confirmed" in the policies and order disclosures)
- [ ] No email address is published. Ontario's consumer rules for internet agreements ask for a telephone number and, if available, an email address: confirm with legal that telephone-only contact is acceptable
- [ ] Confirm delivery coverage outside Toronto. `src/config/delivery-zones.ts` holds a PROPOSED list (York, Peel, Durham, Halton); valid codes elsewhere are asked to contact you. Review the Toronto FSA list too
- [ ] Install a review app (see docs/SHOPIFY_SETUP.md); until then the page shows "No reviews yet"
- [ ] Enable Shop Pay in Shopify Payments if wanted; it is shown only when the live checkout reports it
