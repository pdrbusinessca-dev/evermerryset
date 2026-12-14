# EverMerry Canada — Architecture

EverMerry: "Make Every Season Special." Toronto, Canada. Prices in CAD.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack) | Server components ship minimal JS, so ad traffic lands fast; product pages are prerendered static |
| UI | React 19.3 + TypeScript (strict) | |
| Styling | Tailwind CSS 4.3, tokens in `src/app/globals.css` `@theme` | One token source, no runtime CSS |
| Font | Schibsted Grotesk (self-hosted via `@fontsource-variable`) | No third-party font request, no layout shift |
| Commerce | Shopify Storefront API (planned) behind a `CommerceProvider` interface | UI never imports Shopify shapes |
| Checkout | Shopify hosted checkout (planned) | PCI scope stays with Shopify; no card data touches this app |
| Tracking | Meta Pixel + Conversions API (planned), shared `eventId` for dedup, consent-gated | |

Runtime dependencies added beyond the Next.js scaffold: **one**, the font package. Dev: `axe-core`.

## Folder structure

```
src/
  app/
    page.tsx                 Landing page (12 sections)
    products/[handle]/       Product detail page
    cart/                    Order review + beginCheckout server action
    delivery/ faq/ contact/  Information pages
    policies/[slug]/         7 draft policy pages
    api/meta/events/         Browser → Conversions API relay (no Purchase)
    api/shopify/webhooks/orders-paid/  Verified Purchase → Conversions API
  components/
    ui/          Container/Grid, Button/ButtonLink, Price, QuantityStepper, Missing
    layout/      AnnouncementBar (glass, three messages, CSS glide, pause button, reduced-motion rotator), SiteHeader (mobile menu, cart count), SiteFooter, nav-links
    product/     ProductImage, Gallery (zoom), OptionSelector, BuyBox (sticky add to cart), Upsells
    cart/        CartView (review, update, remove), PurchaseDisclosures
    consent/     ConsentManager (banner + preferences dialog)
    analytics/   MetaPixel (consent-gated loader)
    content/     FAQ, DeliveryEstimates, policy texts and layout
    providers/   CatalogProvider (products + checkout status for client components)
  config/site.ts            Business facts and policy decisions (null = to be confirmed)
  lib/
    commerce/  types, local catalog, Shopify Storefront client, provider selection
    analytics/ Meta event contract, browser tracker, server Conversions API sender
    cart.ts consent.ts client-store.ts   Browser storage stores
docs/       ARCHITECTURE, SHOPIFY_SETUP, META_SETUP
tests/      e2e.py (Playwright) + screenshots/
LAUNCH_CHECKLIST.md
```

## Phase 2 changes
- The Product model now has variants, options, images, specs and bundle contents. Unconfirmed values are `null` and render visibly as "To be confirmed".
- The Shopify provider is selected automatically when `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_ACCESS_TOKEN` are set.
- The cart stays in the browser until checkout, then becomes a Shopify cart through `cartCreate`, and the customer is sent to Shopify's checkout.
- `cacheComponents` is on. Shopify product queries use `"use cache"` with a minutes-level lifetime.
- Headline copy uses sentence case rather than the brief's all-caps, for readability. This is easy to change.
- Dev dependency added: `axe-core`, for accessibility checks in tests.

## Phase 3: single-product cinematic sales page
- `/` is now a long-form sales page for the Premium Christmas Tree, with the Complete Bundle as its upgrade configuration. Product detail pages were removed, and `/products/*` redirects to `/#offer`.
- Scenes are in `src/components/landing/`:
  - `Hero`: the one orchestrated entrance (letterbox bars, word reveal).
  - `Story`: scroll moment 1, a pinned scene where lines light up in sequence.
  - `Offer`: configuration selector, animated price, quantity, sticky mobile purchase bar, specifications.
  - `Arrival`: scroll moment 2, a three-step line that draws as you scroll.
  - `FinalCta`: scroll moment 3, the room warms as you arrive.
- `CartDrawer` is an animated slide-in cart with a focus trap and Escape to close. `/cart` stays as the full order review with disclosures.
- Animation uses Motion for React (`motion`), loaded through `LazyMotion` with the `domAnimation` feature set, plus CSS transitions. GSAP and Lenis are not used.
  - **Reduced motion:** with the OS setting on, the story is not pinned and transform animations are off (`MotionConfig reducedMotion="user"` plus a CSS override).
- **Imagery:** `src/config/photography.ts` defines five photo slots. `Visual` renders the real photo when one is set, or else a labelled SVG illustration from `components/art/`. See `docs/PHOTOGRAPHY_BRIEF.md`.
- **Design references:** awesome-design-md `apple.md` (scene pacing, product on a plain field, tight display leading) and `airbnb.md` (image-first selling, accent reserved for actions). Their identities were not copied.
- **Tokens:**
  - Colours: evergreen night #0E241D, snow #F5F7F5, candle #E7B24E (artwork only), holly #B3122B (buy actions only).
  - Fonts: Bodoni Moda (display, optical sizing) and Schibsted Grotesk (body and interface).
- **Dependencies added:** `motion`, `@fontsource-variable/bodoni-moda`.

## Phase 4: real product photography
- `src/config/product-images.ts` is the single source for all 10 supplied images (alt text, category, printed figures, text-overlay flag). It also sets the gallery order and the editorial placements: hero, story, lighting control, closing.
- **Files:** originals are preserved in `assets/originals/` (not served). Web copies live in `public/images/product/`, served through `next/image` (AVIF/WebP, responsive `sizes`). The hero photo is preloaded, the first gallery image loads eagerly with high fetch priority, and everything else loads lazily.
- **`Gallery`:** one scroll-snap track with native swipe, desktop arrows, a thumbnail row (44 px minimum), arrow-key support, a live counter, and a full-screen `<dialog>` viewer. The square `object-contain` frame keeps the whole tree visible and reserves its space, so the layout doesn't shift.
- **`Features`:** a dedicated size, lighting and density layout built from catalog specs.
- **Specs:** now carry `status: "unverified"` when taken from supplier images. `SpecValue` shows these with an "awaiting confirmation" marker.
- **Removed:** the temporary SVG illustration system (`components/art`, `config/photography.ts`).

## Phase 5: logo and hero banner
- **Logo:** `src/config/brand.ts` points to the supplied file, a byte-identical copy in `public/images/brand/`, with the original in `assets/originals/`. It is never cropped, recoloured or redrawn. `next/image` re-encodes it to AVIF/WebP with alpha at the displayed size: 56px tall on phones (44px below 360px wide) and 64px on tablets and desktops, sized for 2× and 3× screens. The text wordmark was removed from the header, and the header background is now solid evergreen so the logo's feathered plaque blends in. Navigation, cart and menu are unchanged.
- **Hero banner:** the supplied photo (`public/images/hero/christmas-living-room-tree.png`, original preserved), registered as `productImages.heroBanner`. `heroTreeBounds` records where the tree sits in the frame.
  - **Phones and portrait tablets:** copy first, then the photo at its natural 2:3 ratio with nothing cropped. It runs full-width on phones and is capped at 34rem on portrait tablets.
  - **Landscape tablets and desktop (`hero-wide` variant):** the photo fills the right of the hero at full height. `--hero-img` in `globals.css` sizes it to its natural width, capped at 58vw but never below 80% of natural, so any centre crop is at most 10% per side. The tree spans 14–86% of the width, so it is never cut. The copy column's right padding is derived from the same variable, so text can never run under the photo.
  - **Blending:** a light fade on the outer left edge and below the stand, and a bottom fade into the story section. Nothing is laid over the tree.
  - **Entrance:** letterbox bars open, the photo fades up from dark and settles from a 6% scale. Transform animations switch off under reduced motion.
  - **Disclosure:** a caption beside the photo states that the ornaments, gifts and decor are styling.
- The earlier hero image (`livingRoomWarmWhite`) is kept in the config, unplaced, as a spare lifestyle shot for ads.
- `images.qualities: [75, 85, 90]` is set in `next.config.ts`. Next.js 16 rounds any unlisted quality down to 75.

## Logo update (transparent version)
- `public/images/brand/evermerry-canada-logo-transparent.png` (1259 × 742, RGBA) replaces the plaque logo. The supplied file had no real transparency: its checkerboard was drawn into the pixels. `tools/remove-checkerboard-background.py` removes only that background. Letter outlines act as the boundary, checkerboard texture is told apart from letter fill, edges are softened against the white, and empty margins are trimmed. The original is in `assets/originals/`.
- Header sizes: 50px tall below 360px wide, 56px on phones, 60px on tablets and desktop.

## Phase 6: supplied hero banner artwork
- The hero is now the two supplied banner images, used unmodified (`public/images/hero/hero-banner-desktop.png` 1672×941 and `hero-banner-mobile.png` 940×1672; originals in `assets/originals/`). The previous headline and photo hero was removed.
- **`<picture>` via `next/image` `getImageProps`:** the mobile banner shows below 48rem and the desktop banner from 48rem. The browser downloads only the matching file, at quality 90 in AVIF/WebP and responsive sizes. Box aspect ratios are fixed in CSS, so there is no layout shift.
- **Mobile header strip:** the mobile artwork has a header (logo, cart, menu) drawn into it. Its top 150px is hidden by CSS so the real header isn't duplicated; the file itself is unchanged.
- **Click targets:** two transparent, labelled links (`hero-hotspot.tsx`) sit over the drawn buttons, positioned in % from pixel-measured button boxes (`src/config/hero-banner.ts`). Verified within 1px at 320–1920px. "Shop" selects the tree and "Explore" selects the bundle, then both go to `#offer`.
- **Accessibility:** a screen-reader `h1` carries the headline, and the image alt text carries the artwork's text.
- The hero no longer runs any JavaScript or animation apart from the two click targets.

## Phase 7: official pricing (two sizes) and hero legibility
- **Catalog** (`src/lib/commerce/catalog.ts`): two products, each with a `Size` option. Prices:
  - Premium Christmas Tree: 6 ft $43.90, 7 ft $47.90 (before taxes; previously $67.90 / $83.90 until 14 Dec 2026)
  - Complete Christmas Bundle: 6 ft $97.90, 7 ft $127.60
  - Dimensions are per size (47.2" × 47.2" × 72" and 53.1" × 53.1" × 84"). Variants carry size-specific `specs`; supplier-image figures are attached to the 6 ft tree only.
- **Offer:** one shared size choice drives both configuration cards, the price, the bundle difference, the specs and the sticky bar. The cart's bundle upgrade keeps the size.
- **No hard-coded customer-facing prices remain.** The announcement bar, page price summary, final call to action and meta description are computed from the catalog (Shopify once live). The FAQ points to the selector.
- **Hero legibility:** `.hero-art::before/::after` use a pale evergreen tint with `mix-blend-mode: color-burn` at 55%, masked to the copy and delivery zones. A plain dark overlay would dim the baked-in text and lower contrast. Measured contrast gains: headline 17.8 → 18.6:1 (desktop) and 17.2 → 18.3:1 (mobile), delivery 14.8 → 16.0:1 (desktop). The tree zone is unchanged.

## Phase 8: product-first homepage, solid backgrounds
- **Order:** hero banner (unchanged), product, benefits, reviews (hidden until authorized), delivery, FAQ, final call to action.
- **Product section:**
  - Gallery on the left. On the right: the product title, Standard 6 ft / Large 7 ft size choice with dimensions, the tree/bundle configuration, the live price, quantity, Add to cart and estimated delivery.
  - A compact primary upsell card upgrades to the same-size Complete Christmas Bundle, showing the exact price difference. Bundle contents show as "To be confirmed" until provided.
  - Accessory upsells will appear once real accessory products exist in the catalog; none are invented.
- **Removed:** the pinned story section (pine-cone photo background) and the final call to action's photo and glow. The final call to action is now text and a button on a solid background.
- **Backgrounds:** solid only. `--color-snow` #FAF9F5 (primary), `--color-ivory` #F7F7F2 (secondary), `--color-paper` #FFFFFF. No CSS `background-image` anywhere; the hero artwork is an `<img>`. Product photos appear only in the gallery and the remote-control product card. The header and footer keep their solid evergreen.
- **Tests** check the order (product directly after the hero), the palette of every section, zero CSS background images, and the upsell behaviour.

## Rules

1. **Facts live in one place.** Prices, delivery windows and claims come from `config/site.ts` and the catalog. No testimonials, ratings, guarantees or "best seller" labels unless the business provides them.
2. **No simulated checkout.** "Add to cart" is disabled until `SHOPIFY_STORE_DOMAIN` is set and the Shopify provider exists.
3. **Secrets.** Only `NEXT_PUBLIC_*` vars reach the browser. `META_CAPI_ACCESS_TOKEN` is server-only. `.env*` is gitignored.
4. **Money in cents**, formatted with `Intl` `en-CA` / `CAD`.

## Design system

Swiss/International structure: 12-column grid (4 on mobile), flush-left type, hierarchy through size and weight, rules (borders) as section structure instead of cards and shadows.

| Token | Hex | Use |
|---|---|---|
| paper | #FFFFFF | Background |
| ink | #0E2A1F | Text, spruce-black |
| muted | #4A5D55 | Secondary text |
| frost | #EEF2F0 | Surfaces, image placeholders |
| line | #C9D3CE | Hairlines, disabled |
| holly | #B3122B | Primary action + bundle emphasis only |

Type scale: perfect fourth (1.333). The display-size hero price is the one bold element on the page. Avoid tabular figures on prices: in this font they widen the decimal point.

Accessibility baseline in place: skip link, `lang="en-CA"`, visible `:focus-visible` ring, reduced-motion override, 48px minimum tap targets, labelled sections.

## Status (verified)

- `npm run build` and `npm run lint` pass; `/` is prerendered static.
- Playwright check at 390px and 1440px: no horizontal overflow, no console errors.

## Open inputs needed from the business

- Product photography (placeholders are in use).
- Exact contents of the Complete Christmas Bundle.
- Shopify store + Storefront API token; Meta Pixel ID + CAPI token.
- Shipping/return policy text and legal pages.

## Next steps (in order)

1. **Shopify provider** — `lib/commerce/shopify.ts` (products, `cartCreate` → `checkoutUrl`), cart state, enable checkout.
2. **Product detail page** `/products/[handle]` with bundle upsell, delivery estimate and policy links.
3. **Meta tracking** — consent banner, Pixel client component, `/api/meta` CAPI route, shared event IDs.
4. **Playwright suite** in `tests/` (`@playwright/test`): mobile purchase path, a11y via axe.
5. Real imagery via `next/image`, SEO (OG tags, Product JSON-LD), legal pages.

## Phase: bundle removed, individual accessories (Dec 2026)

Supersedes the bundle notes above.

- **One product:** Premium Christmas Tree (artificial tree and stand only), Standard 6 ft $43.90 and Large 7 ft $47.90 (before taxes). The Complete Christmas Bundle, its prices, cards, upsell and cart upgrade were removed (`swapVariant`, `BundleUpgrade`, `SELECT_CONFIG` deleted).
- **Accessories** (`kind: "accessory"`, `src/lib/commerce/catalog.ts`): Decorative Pine Cones $8.90, Multicolor Christmas Lights $12.90, Christmas Ornament Set $16.90. Owner-supplied names, descriptions and prices; no supplier record, so each carries `pendingConfirmation` and shows "Awaiting confirmation". Line icons (`accessory-icon.tsx`) stand in for photos.
- **Offer:** "Make Your Christmas Tree Complete" sits below the size choice (`#accessories`). Independent checkboxes, none preselected; the selection survives size changes. A selection list and the live total (`#offer-price` = tree × quantity + selected accessories) sit above Add to cart. Adding creates one cart line for the tree and one per accessory, then clears the toggles.
- **Cart:** tree line shows "Size: Standard 6 ft" and the dimensions (variant spec, or the `evermerry.dimensions` variant metafield in Shopify). Accessory lines show "Optional accessory".
- **Hero:** the drawn "Explore the Complete Bundle" button now links to `/#accessories` (label keeps the visible words for voice control) until the artwork is replaced.
- **Shopify:** products tagged `evermerry:bundle` are filtered out; `evermerry:pending-confirmation` keeps the label on accessories.

## Phase: Santa's reveal (Dec 2026, first version)

- `src/components/reveal/santa-reveal.tsx`: pins the hero banner under the header for one banner-height of scroll, tears it away and lets the real `#offer` section rise into the opening. Driven by `scrollY` only (one rAF per scroll change, refs, no React state per frame). Hidden when the reveal is complete; `/#offer` lands exactly at the end.
- `choreography.ts`: pure functions of progress: tear line (layered noise + fibres), notch at Santa's grip, strip translation/rotation about the grip, Santa's pose (rotates around his hand so the grip never slips).
- `particles.ts`: two canvases. Back: tear shadows, background snow. Front: paper-fibre rims, warm light, 9 red/gold baubles, 34 sparkles. All positions derive from progress, so reversing is exact.
- Santa asset: `public/images/santa/santa-claus.webp` (supplied illustration, white background removed, proportions unchanged, single layer).
- Reduced motion: the plain banner, no pin, Santa or particles.

### Update: intro without Santa (Dec 2026)

Santa, the paper-fibre (white) edge lines, the warm light and the gold sparkles were removed at the owner's request. The intro keeps the tear (with its shadows), red and gold baubles and six-armed snowflakes (plus small background snow). Component renamed to `src/components/reveal/tear-reveal.tsx`; the Santa asset was deleted.

### Update: tear animation removed (Dec 2026)

The torn-banner reveal (`src/components/reveal/`: pinned banner, tear clip-paths, canvases with baubles and snow) was deleted at the owner's request. The hero is a plain `.hero-art` again (artwork, hotspots, lower-edge dissolve). The product section's two columns use `.rise-in`: a CSS scroll-driven fade with a 28px upward drift (`animation-timeline: view()`), no JS or scroll listeners, reversible with the scroll, off under reduced motion and in browsers without scroll-driven animations. Size choice is now `SizeCards` ("Choose Your Size", no prices on the cards); the single prominent price sits below it. `OptionSelector` was removed (no longer used).

### Update: product page hierarchy (Dec 2026)

Purchase column, in order: identity (title, genuine rating) → "Choose Your Size" cards (no prices) → the one prominent price → "Check Delivery Availability" (light, secondary; one-frame checking state) → "Make It Extra Special" (four compact glass rows, full names, equal heights) → purchase (a compact total only when accessories or quantity > 1 make it differ from the price; quantity + Add to cart side by side when the column is ≥ 22rem, stacked with a full-width button when narrower) → payment line (only with a live checkout). Product information accordions sit below: Product Details, Dimensions & Specifications, Lighting & Features, What's Included, Setup & Care, Returns & Warranty. Two columns from 1024px; one column below.
