# Meta Pixel setup

Status (13 Dec 2026, migration brief): the site uses Pixel / dataset **`2312667409577361`** (browser Pixel).
The previous Pixel `1115279791559820` is no longer used anywhere in the site's tracking.
The Conversions API code remains in the project but is **off** until separately authorized.

## What is connected (verified read-only, 13 Dec 2026)

| Where | Finding |
|---|---|
| Meta Events Manager | Dataset **"emp", ID 2312667409577361**, created 13 Dec 2026 by "Chris Lochan". Owner: business portfolio **"Christopher Lochan", ID 139859571759645**. The Shopify integration shows "Setup complete — waiting for events"; no events received yet. |
| Same portfolio | A second dataset also named "emp", ID 2224684331804141. Not used by this site. Two datasets with the same name are easy to mix up; consider renaming 2312667409577361 to "EverMerry". |
| Shopify → Facebook & Instagram app → Data sharing | Connected to **2312667409577361** ("Christopher Lochan owns this"), Server + Web, data access "Optimized". It previously pointed to "TRC Pixel" 1372536940939190 (Toronto Reseller Channel); that dataset was not deleted. |
| Shopify → Customer events | Only the Facebook & Instagram app pixel. No custom pixel installed. |
| Shopify → Facebook Page | EverMerry, Page ID 1478787708660007. |
| Dataset settings (not changed) | Automatic events: Off. Automatic advanced matching: Off. "Automatically include more detailed page and product info": On. "Measure conversions on customer devices": On. Conversions API with Meta: connection pending. No domain allow list. |

**Confirmed by the owner (13 Dec 2026, 20:03):** the "Christopher Lochan" business portfolio (ID 139859571759645) is
EverMerry's Business Manager, and dataset 2312667409577361 is EverMerry's Pixel. Migration status: the site sends to
2312667409577361 (the old ID is gone from all tracking), and Shopify's Facebook & Instagram app shares checkout events
to the same dataset. The previous dataset ("TRC Pixel" 1372536940939190) and Pixel 1115279791559820 were left
untouched in their own business portfolios.

Still to do in the new Business Manager (owner actions, after launch):
- Verify the domain `evermerry.ca` (Business Settings → Brand safety → Domains) once the site is live on it.
- Check every event in Events Manager → Test events on the live site (steps below).
- Optional: rename dataset "emp" (2312667409577361) to "EverMerry"; the portfolio also holds a second dataset named "emp"
  (2224684331804141).
- Optional: add a domain allow list (Traffic permissions) for evermerry.ca and cahsne-1g.myshopify.com.

## Who sends which event (no duplicates)

| Event | Sent by | When | Data |
|---|---|---|---|
| PageView | Site (evermerry.ca) | First page view after consent, then once per Next.js route change | — |
| ViewContent | Site | The product section first comes into view | content_ids, content_type, content_name, contents, value, CAD |
| AddToCart | Site | Only after the cart (Shopify, when connected) confirms the lines were added | content_ids, product_ids, content_name, contents, num_items, value, CAD |
| InitiateCheckout | **Shopify's Facebook & Instagram app** | Shopify's `checkout_started`, when the customer is actually in Shopify's checkout | Shopify's checkout data |
| AddPaymentInfo | Shopify's app | Shopify's checkout | Shopify's checkout data |
| Purchase | **Shopify's Facebook & Instagram app** (browser + server, deduplicated by Shopify) | Only for a completed order | Shopify's order data |

- The site's `NEXT_PUBLIC_META_CHECKOUT_EVENTS` stays `shopify` (the default), so the site never sends InitiateCheckout
  or Purchase while Shopify's app shares data to the same dataset.
- **Do not** install `docs/shopify-custom-pixel-meta.js` while the app shares data to 2312667409577361: Purchase would be
  counted twice. It is kept only as a fallback if the app's data sharing is ever turned off.
- **Do not** turn on this site's Conversions API relay (`META_CAPI_ENABLED`) while the app sends server events: it
  would be a second server source for the same dataset.
- Checkout events follow Shopify's own customer-privacy settings (Settings → Customer privacy), not the site's cookie
  banner. Shopify reports the Canada market uses a cookie banner and data-sharing opt-out.
- The Facebook & Instagram app's pixel also runs on Shopify's own Online Store theme (cahsne-1g.myshopify.com). The
  headless site does not use that theme; visits there would be tracked separately by Shopify.

## How it is installed in the site

- One loader for the whole site: `src/components/analytics/meta-pixel.tsx`, mounted once in the root layout. It uses
  Meta's official base code (the snippet from the brief, adapted: `fbevents.js` loaded `async`, `init` guarded so it
  runs exactly once per page load).
- **Consent first.** Nothing from Meta loads until the visitor chooses "Accept all" or turns on Advertising in Cookie
  preferences. Withdrawing consent sends `fbq('consent','revoke')`.
- The `<noscript>` image from Meta's snippet is deliberately left out: it would send PageView without consent.
- The snippet's inline `fbq('track','PageView')` is replaced by one PageView per page view, including client-side
  navigation, guarded so React re-renders can't repeat it.
- Automatic event detection is off (`fbq('set','autoConfig',false,…)`), so only the events above are sent.
- The ID lives in one place: `DEFAULT_META_PIXEL_ID` in `src/lib/analytics/meta.ts`. `NEXT_PUBLIC_META_PIXEL_ID`
  overrides it; an empty value turns the Pixel off (the static preview does this).
- `content_ids` are Shopify's numeric variant IDs (the number at the end of the GID). Check one catalog item in
  Commerce Manager: if Shopify's catalog uses another format (e.g. `shopify_CA_<product>_<variant>`), change
  `metaContentId()` so the site and the catalog match.

## Conversions API (off)

`META_CAPI_ENABLED=true` (server), `NEXT_PUBLIC_META_CAPI=enabled` (browser) and `META_CONVERSIONS_API_ACCESS_TOKEN`
would turn on the server relay. Not authorized, and redundant while Shopify's app sends server events (see above).
Requirements if ever needed: a Conversions API access token generated in Events Manager for 2312667409577361, set
only as a server environment variable (never `NEXT_PUBLIC_`), and a deduplication review first.

## Verify on the live site (Meta Events Manager → dataset 2312667409577361 → Test events)

1. Open the live site, accept cookies. Expect one `PageView`. Navigate to FAQ: one more `PageView`.
2. Scroll to the tree: `ViewContent`. Add to cart: `AddToCart` with contents and value.
3. Continue to Checkout: `InitiateCheckout` from Shopify's app as the checkout opens.
4. Purchase: only with a Shopify **test order** if test mode is already set up; never a real paid order.
5. Exactly one of each event; no Purchase without an order. Meta Pixel Helper should show only 2312667409577361.
6. After launch, verify `evermerry.ca` in Business Settings → Brand safety → Domains for the new portfolio.
