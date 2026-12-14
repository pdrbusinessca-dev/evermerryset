# EverMerry: decisions needed before launch

Generated from the source on 10 Dec 2026. Every item below is currently missing or
unverified in the project. The site does not guess any of them.

The product page (homepage) and the FAQ show no placeholders: unconfirmed facts are left
out, or the text points to the checkout. The delivery page and the seven policy pages still
show "To be confirmed" markers for the missing decisions below.

## Product and supplier (Aosom)

The 6 ft specifications were checked against the text of the Aosom listing
1PESC9LHS0800 on 10 Dec 2026.

Published (6 ft only):
- 350 LED, pre-lit.
- Warm white and multicolour.
- 11 preset modes.
- 1,078 branch tips.
- 17 lbs and 6 W.
- Power: input 120 V, 60 Hz, 0.2 A; output 30 V, 0.2 A, 6 W.
- Plastic branches; plastic and steel stand.
- Hinged branches, sectional design.
- Assembly required; allow about 30–45 minutes to shape the branches.
- Dimensions: 47.2" × 47.2" × 72".

40 decorative pine cones (6 ft) are now published, confirmed by the owner on 10 Dec 2026 and matching the supplier's 6 ft graphic. The Natural Decorative Pine Cones upsell was removed.

Removed because the listing text doesn't state them:
- The remote control, timer and dimming.

The supplier images may still show a remote. Confirm before mentioning it.

Conflict: the listing's comparison table says 70.9" tall. The site keeps your confirmed 72".

7 ft: nothing from the 6 ft listing is applied. **Confirm whether the 7 ft also comes with pine cones, and how many.** Weight, wattage, lighting, materials and
power still need the 7 ft source.

Warranty: Aosom states a one-year warranty against material and manufacturing defects.
That is the supplier's warranty, not an EverMerry guarantee, so it is not shown. Decide
whether EverMerry offers or passes on a warranty.

Reviews: the Aosom listing shows a 4.9 average from 9 global ratings, but no individual
review text. There is no permission to reuse them, so nothing is imported. The Customer
Reviews section shows its empty state. Genuine reviews can be added in
`src/content/reviews/evermerry.ts`, or through a Shopify review app.

The three accessories are still flagged `pendingConfirmation` in the data (and the
`evermerry:pending-confirmation` tag in Shopify). The flag is no longer shown to
customers. Confirm for each one:
- Supplier availability and stock.
- Lead time and whether it ships with the tree or separately.
- Exact contents (for example, how many ornaments).
- Light string length, bulb count and power source.
- Star topper power source and fit on the tree top.
- Image rights for the four photos.

Remove the tag (or `pendingConfirmation`) only after these are confirmed. In Shopify, the
store's own inventory decides whether an item can be bought.

## Delivery and shipping
- Superseded 13 Dec 2026 (owner reconfirmed 17:40): nearby Toronto areas — same-day delivery may be available for orders before 12 PM (America/Toronto), subject to address eligibility and operational availability; orders after 12 PM within 2 calendar days. Farther areas — 1–3 calendar days after purchase, never same-day. Unknown postal codes — contact us. Set once in `site.delivery` and `deliveryServices.sameDay` (src/config/site.ts); every page and the postal code checker read it from there. (Earlier, 10 Dec: 2–4 / 2–6 calendar days — retired.)
- Shopify checkout (read-only review, 13 Dec 2026): the Canada market offers Standard (free, 2–4 business days) and Express ($12.00, 1–2 business days); Local delivery is on but cannot be selected at checkout because Shopify could not verify the shop location address; Delivery estimates are off. The checkout therefore does not yet show a same-day or 1–3 day option. Owner to align Shopify's shipping options with the policy.
  Both are shown as estimates, not guarantees, on the estimator, the delivery page and
  the FAQ.
- Missing: processing time, shipping fees, delivery areas (the York, Peel, Durham and
  Halton postal code list is PROPOSED, `confirmed: false`), shipping origin, delivery
  providers, tracking availability, and the failed-delivery or wrong-address procedure.

## Returns, refunds and cancellations
- Missing: return window, return conditions, non-returnable items, who pays return
  shipping, refund method, refund processing time and cancellation window.

## Purchase terms, payment and tax
- Missing: accepted payment methods (Shop Pay is shown only when Shopify confirms it),
  whether listed prices include sales tax (HST), and when an order is accepted.

## Business identity
- Legal business name: none is published.
- Address: RESOLVED 10 Dec 2026. The owner confirmed 139 Main Street, Unionville, Markham, Ontario, L3R 2G6, which is also the warehouse. Geocoded with OpenStreetMap Nominatim to 43.8655466, -79.3105079 (node 896786523) and checked by reverse lookup. Note: OpenStreetMap lists retail tenants at 139 (a restaurant, dry cleaner, gelato shop and florist on Historic Main Street), so confirm that "warehouse" is the right public label for this address.
- Support hours of Monday–Friday, 9:00 AM–5:00 PM ET are shown, as supplied in an earlier
  brief. Confirm them.
- No email address is published, by owner decision.
- Effective dates for all seven policies.
- Data retention periods (privacy policy).
- Legal review of all policies. Completing them does not make them compliant.

## Privacy, cookies and tracking (verified in code)
- The Meta Pixel (`src/components/analytics/meta-pixel.tsx`) loads only when
  `NEXT_PUBLIC_META_PIXEL_ID` is set AND the visitor accepts advertising cookies.
  The cookie choice controls whether the script runs.
- The Conversions API (`src/app/api/meta/events/route.ts`) needs `META_CONVERSIONS_API_ACCESS_TOKEN`.
- Neither value is set in this project (`.env.example` is empty), so no Meta tracking runs
  today. No analytics tool is installed.
- The cookie banner and policies describe Meta as optional and consent-only. If you decide
  not to use Meta advertising, the banner and the Meta sections of the privacy and cookie
  policies should be removed. If you do use it, set both values in production.

## Location section ("Markham")
- Updated 10 Dec 2026: the section shows an embedded **Google Map** of the address, and Get Directions opens Google Maps directions. Leaflet and OpenStreetMap were removed.
- **Google Maps key (recommended before launch):** without a key the site uses Google's keyless embed. To use the official Maps Embed API, create a key in Google Cloud and enable only the "Maps Embed API". Restrict it to the HTTP referrers `https://evermerry.ca/*` and `https://www.evermerry.ca/*`, then set `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY` in the hosting environment and redeploy. The Embed API has no usage charge. This key is meant to appear in the page, which is why the referrer restriction matters.
- **Postal code:** Google Maps lists 139 Main St Unionville under **L3R 1R8**. The site shows L3R 2G6, as you confirmed. The map pin is placed by street address, so it is correct either way, but Google's place card inside the map shows L3R 1R8. Confirm which code is right; if it's L3R 1R8, update `business.address` in `src/config/site.ts` and the three address lines in `src/config/location.ts`.

## SEO
- Set `NEXT_PUBLIC_SITE_URL=https://evermerry.ca` in production. Canonical URLs, the sitemap,
  Open Graph and structured data use it.
- Organization structured data omits the postal address until it is confirmed.

## Homepage trust row (13 Dec 2026)
- The old announcement bar ("Christmas is here" / "Trees from…") was removed from the site.
- 13 Dec 2026 (later): a new glass announcement bar was added at the owner's request, with only these three messages: "BEST CHRISTMAS TREE DEALS IN TORONTO", "FAST DELIVERY ACROSS TORONTO & GTA", "SAME-DAY EXPRESS AVAILABLE IN ELIGIBLE TORONTO AREAS" (`src/components/layout/announcement-bar.tsx`). "Best … deals" is a comparative price claim: keep evidence that supports it (see the Competition Act item in LAUNCH_CHECKLIST.md).
- The four items under the hero are: Fast & Secure Delivery, Secure Payments, 3 Years of Experience and Happy Customers.
- The owner confirmed on 13 Dec 2026 that EverMerry has been in business for **3+ years** and already has **its own satisfied customers**. Keep the evidence on file, for example first-sale date, order history and customer feedback, since these are factual claims.
- The row shows no customer counts, ratings or percentages.
- "Secure Payments" names **Shop Pay** only when Shopify's payment settings report it as enabled. Until then it says "Safe and secure checkout, powered by Shopify."

## Delivery policy change (13 Dec 2026, replaces the 10 Dec estimates)

- Toronto (the verified Toronto FSA list in `src/config/delivery-zones.ts`): same-day delivery for orders placed before
  12:00 PM Toronto local time, subject to address eligibility and operational availability. Orders placed at or after
  12:00 PM: estimated within 2 calendar days. The cutoff applies every day (the owner's brief names no business-day limit).
- Farther areas (the outside-Toronto list, still a proposal awaiting confirmation): 1–3 calendar days after purchase,
  never same-day.
- Any other postal code: no estimate; the customer is asked to contact EverMerry.
- Source of truth: `site.delivery` and `deliveryServices.sameDay` in `src/config/site.ts`, wording in `src/lib/delivery.ts`.
- CONFLICT: the hero banner artwork still prints "Toronto 2–4 calendar days" and "Further areas in Toronto 2–6
  calendar days". Replacement artwork is needed.

## Meta Business Manager (13 Dec 2026)
- EverMerry's Business Manager is the "Christopher Lochan" business portfolio, ID 139859571759645 (owner, 13 Dec 2026).
- EverMerry's Pixel / dataset is 2312667409577361 (in that portfolio). It replaced 1115279791559820 in the site.
- Shopify's Facebook & Instagram app shares data to 2312667409577361; the site sends PageView, ViewContent and AddToCart,
  Shopify sends InitiateCheckout and Purchase. Conversions API from the site stays off unless separately authorized.
