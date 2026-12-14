# Production-domain configuration (build with NEXT_PUBLIC_SITE_URL=https://evermerry.ca, run against `next start -p 3100`).
# Host-based behaviour (www redirect, HSTS, noindex elsewhere) is checked by sending the Host header the real domain would send.
import json, re, urllib.request, http.client
res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
def get(path, host=None):
    c = http.client.HTTPConnection("127.0.0.1", 3100, timeout=30)
    c.request("GET", path, headers={"Host": host} if host else {})
    r = c.getresponse(); body = r.read().decode("utf-8", "replace"); h = {k.title(): v for k, v in r.getheaders()}; c.close()
    return r.status, h, body
PAGES = ["/", "/delivery", "/faq", "/contact", "/policies/shipping", "/policies/returns", "/policies/privacy"]
for path in PAGES:
    st, h, html = get(path, "evermerry.ca")
    canon = re.findall(r'<link rel="canonical" href="([^"]+)"', html)
    ogurl = re.findall(r'<meta property="og:url" content="([^"]+)"', html)
    ogimg = re.findall(r'<meta property="og:image" content="([^"]+)"', html)
    twimg = re.findall(r'<meta name="twitter:image" content="([^"]+)"', html)
    want = "https://evermerry.ca" + ("" if path == "/" else path)
    ok(st == 200 and canon == [want], f"{path}: one canonical {canon}")
    ok(ogurl == [want], f"{path}: og:url {ogurl}")
    ok(ogimg and all(u.startswith("https://evermerry.ca/") for u in ogimg) and twimg and twimg[0].startswith("https://evermerry.ca/"), f"{path}: og/twitter image on https://evermerry.ca")
    ok(not re.search(r"(?:https?:)?//(?:localhost|127\.0\.0\.1|[a-z0-9-]+\.vercel\.app|[a-z0-9-]+\.netlify\.app)", html), f"{path}: no localhost or staging URLs")
    ok(not re.search(r'(?:src|href)="http://', html), f"{path}: no http:// assets (mixed content)")
    ok(h.get("Strict-Transport-Security") == "max-age=31536000" and "X-Robots-Tag" not in h, f"{path}: HSTS on evermerry.ca, indexable")
st, h, html = get("/", "evermerry.ca")
ld = [json.loads(x) for x in re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S)]
flat = json.dumps(ld)
urls = re.findall(r'"(https?://[^"]+)"', flat)
ok(ld and all(u.startswith("https://evermerry.ca") or u.startswith("https://schema.org") or u.startswith("https://cdn.shopify.com") for u in urls), f"structured data URLs all on https://evermerry.ca ({len(urls)})")
# www → apex, one hop, path and query kept
st, h, _ = get("/delivery?size=7ft", "www.evermerry.ca")
ok(st == 308 and h.get("Location") == "https://evermerry.ca/delivery?size=7ft", f"www → https://evermerry.ca, one permanent redirect ({st} {h.get('Location')})")
st, h, _ = get("/", "www.evermerry.ca")
ok(st == 308 and h.get("Location") in ("https://evermerry.ca", "https://evermerry.ca/"), f"www root → https://evermerry.ca/ ({st} {h.get('Location')})")
st, h, _ = get("/", "evermerry.ca")
ok(st == 200, "apex serves the site directly (no redirect loop)")
# Any other host: never indexed
st, h, _ = get("/", "evermerry-preview.example")
ok(h.get("X-Robots-Tag") == "noindex", "other hosts (previews) send X-Robots-Tag: noindex")
# robots + sitemap
st, h, robots = get("/robots.txt", "evermerry.ca")
ok("Sitemap: https://evermerry.ca/sitemap.xml" in robots and "Host: https://evermerry.ca" in robots and "Disallow: /api/" in robots, "robots.txt points to the evermerry.ca sitemap")
st, h, sm = get("/sitemap.xml", "evermerry.ca")
locs = re.findall(r"<loc>([^<]+)</loc>", sm)
ok(locs and all(l.startswith("https://evermerry.ca/") or l == "https://evermerry.ca" for l in locs) and "https://evermerry.ca/delivery" in locs, f"sitemap: {len(locs)} URLs, all https://evermerry.ca")
st, h, cart = get("/cart", "evermerry.ca")
ok('name="robots" content="noindex' in cart and not re.findall(r'<link rel="canonical"', cart), "cart: noindex, no inherited canonical")
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
