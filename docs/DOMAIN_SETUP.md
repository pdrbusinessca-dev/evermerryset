# evermerry.ca: production domain

Status (13 Dec 2026): **configured in the code, not yet live.** There is no production deployment yet:
the project has never been hosted, so evermerry.ca still shows GoDaddy's parking page.

## What evermerry.ca points to today (public DNS, checked 13 Dec 2026)

| Name | Type | Value | Note |
|---|---|---|---|
| evermerry.ca | NS | ns09.domaincontrol.com, ns10.domaincontrol.com | DNS is managed at **GoDaddy** |
| evermerry.ca | A | 3.33.130.190 | GoDaddy parking ("parked free, courtesy of GoDaddy.com") |
| evermerry.ca | A | 15.197.148.33 | GoDaddy parking |
| www.evermerry.ca | CNAME | evermerry.ca | |
| evermerry.ca | MX / TXT | none | no email or verification records exist, so none can be lost |

`http://evermerry.ca` shows the GoDaddy parking page; `https://evermerry.ca` does not load (no certificate).
The zone serial is 2026121300, so the zone was last edited on 13 Dec 2026.

## In the code (done)

- Production URL `https://evermerry.ca` (`site.url`; `NEXT_PUBLIC_SITE_URL` overrides it, localhost stays for `next dev`).
- Every indexable page has its own canonical URL, `og:url`, Open Graph and X/Twitter image, all absolute HTTPS on evermerry.ca.
- `sitemap.xml` and `robots.txt` use https://evermerry.ca. Builds for any other URL block all crawling.
- Structured data (Organization, Product, offers) uses https://evermerry.ca.
- `www.evermerry.ca/<path>` → `https://evermerry.ca/<path>`: one permanent (308) redirect, path and query kept. Set in Vercel → Project → Domains only (not in `next.config.ts`): `evermerry.ca` serves Production.
- `Strict-Transport-Security: max-age=31536000` on evermerry.ca (no preload, no subdomains).
- Any other host (a platform or preview URL) answers with `X-Robots-Tag: noindex`.
- Checked by `tests/domain_check.py`.

## What has to happen to make it live (needs your accounts)

The site needs a Node.js host: it uses server actions (checkout), API routes and the Shopify webhook, so a static host
such as GoDaddy web hosting cannot run it. **Vercel** (the maker of Next.js) is the simplest fit.

1. **Create the production deployment.** On the host, import the project (a Git repository is the usual way), set
   the environment variables from `.env.example`, including `NEXT_PUBLIC_SITE_URL=https://evermerry.ca` and the
   Shopify tokens (server-only). Deploy once and check the platform URL.
2. **Add the domains to that one project.** Add `evermerry.ca` as the primary domain and `www.evermerry.ca`, set to
   redirect to `evermerry.ca`. The host then shows the **exact DNS records** it needs. Use those values; do not copy
   values from elsewhere.
3. **At GoDaddy (DNS → Manage DNS for evermerry.ca):**
   - Turn off domain **parking / forwarding** for evermerry.ca, if GoDaddy shows it as on.
   - **Replace** the two `A @` records (3.33.130.190 and 15.197.148.33) with the record(s) the host gives for the root.
   - **Change** `CNAME www` (now `evermerry.ca`) to the value the host gives for www.
   - Add any TXT verification record the host asks for.
   - Delete nothing else. If email is added later (MX, SPF/DKIM TXT), it is unaffected by these changes.
4. **HTTPS:** the host issues the certificate once DNS points to it (usually minutes, up to 48 h for DNS to spread).
   HTTP → HTTPS redirection is done by the host.
5. **Verify:** https://evermerry.ca loads the site; http:// and www both end on https://evermerry.ca in one hop; the
   browser shows a valid certificate; `python3 tests/domain_check.py`-style checks against the live URL pass.

## Shopify (no change made; confirm before changing anything)

- Checkout stays on Shopify: the site sends the cart to Shopify's `checkoutUrl`, whatever the site's domain.
  No Shopify setting is needed for evermerry.ca to work.
- **Do not connect the root `evermerry.ca` to Shopify** (Settings → Domains): Shopify would then need the same DNS
  records and the website would stop loading there.
- Links back from Shopify's checkout and emails use the store's primary domain in Shopify. Check what it is
  (Settings → Domains). If it's the `.myshopify.com` address, customers returning from checkout see that address.
  A branded subdomain (for example shop.evermerry.ca) can be connected to Shopify later. That's a separate decision
  with its own DNS record from Shopify; ask before doing it.
- Meta Pixel 2312667409577361 needs no change: it runs on whichever domain serves the site. After launch, verify the
  domain `evermerry.ca` in Meta Business Settings → Brand safety → Domains, and add it to Aggregated Event Measurement if
  Events Manager asks.
