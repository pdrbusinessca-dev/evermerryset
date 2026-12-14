# Meta Pixel: consent gating, single init, PageView per page view, ecommerce events and their data.
# The sandbox can't reach Meta, so fbevents.js is replaced by a recorder that logs every fbq call
# (it verifies what the site sends, not Meta's receipt; use Events Manager Test Events on the live site for that).
from playwright.sync_api import sync_playwright
import json
B = "http://127.0.0.1:3100"; PID = "2312667409577361"; OLD = "1115279791559820"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
RECORDER = """(function(){var w=window;w.__fbqLog=w.__fbqLog||[];var f=function(){w.__fbqLog.push(JSON.parse(JSON.stringify([].slice.call(arguments))));};
(w.fbq.queue||[]).forEach(function(a){f.apply(null,a)});w.fbq.queue=[];w.fbq.callMethod=f;})();"""
def setup(ctx, stats):
    def handle(route):
        stats["script"] += 1
        route.fulfill(status=200, content_type="application/javascript", body=RECORDER)
    ctx.route("https://connect.facebook.net/**", handle)
    ctx.route("https://www.facebook.com/tr**", lambda r: (stats.__setitem__("img", stats["img"] + 1), r.fulfill(status=200, body="")))
def log(p): return p.evaluate("window.__fbqLog || []")
def tracks(p, name=None): return [c for c in log(p) if c[0] == "track" and (name is None or c[1] == name)]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vw, vh, mobile in ((1440, 900, False), (390, 844, True)):
        tag = f"{vw}px"
        # 1. No choice yet, then "Reject non-essential": nothing from Meta at all.
        stats = {"script": 0, "img": 0, "relay": 0}
        ctx = b.new_context(viewport={"width": vw, "height": vh}, is_mobile=mobile, has_touch=mobile); setup(ctx, stats)
        p = ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: m.type == "error" and "google" not in m.text.lower() and "403" not in m.text and errs.append(m.text))
        p.goto(B + "/", wait_until="networkidle")
        ok(stats["script"] == 0 and p.evaluate("typeof window.fbq") == "undefined", f"{tag} no Pixel before a cookie choice")
        p.get_by_role("button", name="Reject non-essential").first.click(); p.wait_for_timeout(300)
        p.locator("#offer").scroll_into_view_if_needed(); p.wait_for_timeout(500)
        ok(stats["script"] == 0 and p.evaluate("typeof window.fbq") == "undefined" and stats["img"] == 0, f"{tag} no Pixel after rejecting advertising cookies")
        # 2. Accept all: base code once, init once with the ID, one PageView.
        p.evaluate("localStorage.removeItem('em_consent_v1')"); p.reload(wait_until="networkidle")
        p.get_by_role("button", name="Accept all").first.click(); p.wait_for_timeout(600)
        L = log(p)
        inits = [c for c in L if c[0] == "init"]
        ok(stats["script"] == 1 and inits == [["init", PID]], f"{tag} accepting loads fbevents.js once and inits {PID} once ({stats['script']}, {inits})")
        ok(["set", "autoConfig", False, PID] in L, f"{tag} automatic event detection off (only our events)")
        ok(len(tracks(p, "PageView")) == 1, f"{tag} one PageView after accepting")
        ok(p.evaluate("document.querySelectorAll('script[src*=\"fbevents.js\"]').length") == 1, f"{tag} one base script tag")
        ok(all(c[1] != OLD for c in L if c[0] == "init") and not any(OLD in json.dumps(c) for c in L), f"{tag} old Pixel {OLD} is never initialised or referenced")
        # 3. Fresh load with consent stored: PageView once, ViewContent once with full data.
        p.reload(wait_until="networkidle"); p.wait_for_timeout(400)
        ok(len(tracks(p, "PageView")) == 1 and len([c for c in log(p) if c[0] == "init"]) == 1, f"{tag} page load: one init, one PageView")
        p.locator("#offer-title").scroll_into_view_if_needed(); p.wait_for_timeout(700)
        vc = tracks(p, "ViewContent")
        ok(len(vc) == 1, f"{tag} one ViewContent when the product is viewed ({len(vc)})")
        if vc:
            d = vc[0][2]
            ok(d.get("currency") == "CAD" and d.get("value") == 43.9 and d.get("content_type") == "product" and d.get("content_name") == "Premium Christmas Tree, 6 ft"
               and d.get("content_ids") == ["local:premium-christmas-tree:6ft"] and d.get("contents") == [{"id": "local:premium-christmas-tree:6ft", "quantity": 1, "item_price": 43.9}]
               and isinstance(vc[0][3].get("eventID"), str), f"{tag} ViewContent data {d}")
        p.evaluate("window.scrollTo(0,0)"); p.wait_for_timeout(300); p.locator("#offer-title").scroll_into_view_if_needed(); p.wait_for_timeout(500)
        ok(len(tracks(p, "ViewContent")) == 1, f"{tag} scrolling back does not repeat ViewContent")
        # 4. AddToCart: 7 ft, quantity 2, plus one accessory.
        p.locator("#size-select label").nth(1).click()
        p.locator("#offer [data-testid=purchase] button[aria-label^='Increase'], #offer [data-testid=purchase] button:has-text('+')").first.click()
        p.locator("[data-accessory=illuminated-star-tree-topper]").click(force=True)
        p.locator("#offer [data-testid=purchase] button", has_text="Add to cart").first.click(); p.wait_for_timeout(400)
        atc = tracks(p, "AddToCart")
        cart = json.loads(p.evaluate("localStorage.getItem('em_cart_v1')"))
        ok(len(atc) == 1 and len(cart) == 2, f"{tag} one AddToCart, after the cart stored the lines ({len(atc)}, {cart})")
        if atc:
            d = atc[0][2]
            ok(d.get("value") == 110.7 and d.get("num_items") == 3 and d.get("currency") == "CAD"
               and d.get("contents") == [{"id": "local:premium-christmas-tree:7ft", "quantity": 2, "item_price": 47.9}, {"id": "local:illuminated-star-tree-topper:default", "quantity": 1, "item_price": 14.9}]
               and d.get("content_name") == "Premium Christmas Tree, 7 ft + Illuminated Christmas Tree Star Topper"
               and d.get("product_ids") == ["local:premium-christmas-tree", "local:illuminated-star-tree-topper"], f"{tag} AddToCart data {d}")
        ids = [c[3]["eventID"] for c in tracks(p)]
        ok(len(ids) == len(set(ids)), f"{tag} every event has its own event ID")
        p.keyboard.press("Escape"); p.wait_for_timeout(600)
        p.evaluate("window.scrollTo(0,0)"); p.wait_for_timeout(500)
        # 5. Client-side navigation: one PageView per route, no new init.
        before = len(tracks(p, "PageView"))
        if mobile:
            p.goto(B + "/delivery", wait_until="networkidle")  # full load on mobile path
            ok(len(tracks(p, "PageView")) == 1 and len([c for c in log(p) if c[0] == "init"]) == 1, f"{tag} full page load of /delivery: one init, one PageView")
        else:
            p.locator("footer a[href='/delivery']").first.click(); p.wait_for_url("**/delivery"); p.wait_for_timeout(500)
            ok(len(tracks(p, "PageView")) == before + 1 and len([c for c in log(p) if c[0] == "init"]) == 1, f"{tag} client navigation to /delivery: +1 PageView, no second init")
            p.locator("footer a[href='/contact']").first.click(); p.wait_for_url("**/contact"); p.wait_for_timeout(500)
            ok(len(tracks(p, "PageView")) == before + 2, f"{tag} client navigation to /contact: +1 PageView")
        # 6. Cart: opening it or a checkout that doesn't open sends no InitiateCheckout; upsell add sends AddToCart.
        p.goto(B + "/cart", wait_until="networkidle"); p.wait_for_timeout(300)
        n_atc = len(tracks(p, "AddToCart"))
        ok(len(tracks(p, "InitiateCheckout")) == 0, f"{tag} viewing the cart sends no InitiateCheckout")
        p.get_by_test_id("upsell-add").first.click(); p.wait_for_timeout(300)
        ok(len(tracks(p, "AddToCart")) == n_atc + 1, f"{tag} upsell add sends one AddToCart")
        p.get_by_role("button", name="Continue to Checkout").click(); p.wait_for_timeout(1500)
        ok(len(tracks(p, "InitiateCheckout")) == 0 and "Online checkout is not open yet" in p.locator("body").inner_text(),
           f"{tag} checkout not created (Shopify not connected): no InitiateCheckout")
        ok(len(tracks(p, "Purchase")) == 0, f"{tag} the site never sends Purchase")
        # 7. Withdrawing consent: Pixel told, nothing more sent.
        p.evaluate("localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'x'})); window.dispatchEvent(new Event('em:store:em_consent_v1'))"); p.wait_for_timeout(300)
        n = len(tracks(p))
        revoked = ["consent", "revoke"] in log(p)
        p.goto(B + "/", wait_until="networkidle")  # a fresh page: the Pixel must stay unloaded now
        p.locator("#offer [data-testid=purchase] button", has_text="Add to cart").first.click(); p.wait_for_timeout(600)
        ok(revoked and len(tracks(p)) == 0 and p.evaluate("typeof window.fbq") == "undefined", f"{tag} after withdrawing consent: consent revoke sent, no further events")
        ok(stats["img"] == 0, f"{tag} no noscript image beacon")
        ok(not errs, f"{tag} no console errors {errs[:2]}")
        ctx.close()
    b.close()
# Old Pixel ID absent from every page and every script the site serves; new ID present in the client bundle.
import re, urllib.request
pages = ["/", "/cart", "/delivery", "/faq", "/contact"] + [f"/policies/{x}" for x in ("shipping", "returns", "cancellation", "purchase-terms", "terms", "privacy", "cookies")]
srcs, html_all = set(), ""
for path in pages:
    h = urllib.request.urlopen(B + path).read().decode(); html_all += h
    srcs.update(re.findall(r'src="(/_next/static/[^"]+\.js)"', h))
js_all = "".join(urllib.request.urlopen(B + s_).read().decode() for s_ in sorted(srcs))
ok(OLD not in html_all and OLD not in js_all, f"old Pixel {OLD} absent from {len(pages)} pages and {len(srcs)} scripts")
ok(PID in js_all and "<noscript><img" not in html_all.replace(" ", "") and "facebook.com/tr?" not in html_all, f"new Pixel {PID} in the client bundle; no consent-bypassing noscript image")
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
