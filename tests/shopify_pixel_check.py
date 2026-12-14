# Meta events against the REAL Shopify cart (Shopify-mode build on `next start -p 3100`).
# fbevents.js is replaced by a recorder (the sandbox can't reach Meta); checks what the site sends.
from playwright.sync_api import sync_playwright
import os, re
B = "http://127.0.0.1:3100"; PID = "2312667409577361"; OLD = "1115279791559820"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
CONSENT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:true,advertising:true,decidedAt:'test'}))"
RECORDER = """(function(){var w=window;var f=function(){w.__emReport(JSON.parse(JSON.stringify([].slice.call(arguments))));};
(w.fbq.queue||[]).forEach(function(a){f.apply(null,a)});w.fbq.queue=[];w.fbq.callMethod=f;})();"""
CALLS = []
proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
T6, ORN = "69728074498272", "69728077250784"
with sync_playwright() as pw:
    b = pw.chromium.launch(proxy={"server": proxy, "bypass": "127.0.0.1,localhost"} if proxy else None)
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, ignore_https_errors=True); ctx.add_init_script(CONSENT)
    ctx.route("https://connect.facebook.net/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body=RECORDER))
    ctx.route("https://www.facebook.com/tr**", lambda r: r.fulfill(status=200, body=""))
    ctx.expose_function("__emReport", lambda call: CALLS.append(call))
    p = ctx.new_page()
    allcalls = lambda: list(CALLS)
    tracks = lambda n: [c for c in allcalls() if c[0] == "track" and c[1] == n]
    p.goto(B + "/", wait_until="networkidle"); p.wait_for_timeout(500)
    ok([c for c in allcalls() if c[0] == "init"] == [["init", PID]], f"inits only {PID}")
    p.locator("#offer-title").scroll_into_view_if_needed(); p.wait_for_timeout(700)
    vc = tracks("ViewContent")
    ok(len(vc) == 1 and vc[0][2]["content_ids"] == [T6] and vc[0][2]["value"] == 43.9, f"ViewContent uses the real Shopify variant ID {vc[0][2]['content_ids'] if vc else None}")
    p.locator("#size-select label").nth(0).click()
    p.locator("[data-accessory=christmas-ornament-set]").click(force=True)
    p.locator("#offer [data-testid=purchase] button", has_text=re.compile("Add to cart")).first.click()
    p.wait_for_selector("[role=dialog][aria-labelledby=drawer-title]", timeout=20000); p.wait_for_timeout(800)
    atc = tracks("AddToCart")
    ok(atc and atc[0][2]["content_name"] == "Premium Christmas Tree, 6 ft + Christmas Ornament Set", f"AddToCart content_name without Shopify's 'Default Title': {atc[0][2]['content_name'] if atc else None}")
    ok(len(atc) == 1 and sorted(atc[0][2]["content_ids"]) == sorted([T6, ORN]) and abs(atc[0][2]["value"] - 60.8) < 0.001, f"one AddToCart after Shopify confirmed the lines: {atc[0][2] if atc else None}")
    p.goto(B + "/cart", wait_until="networkidle"); p.wait_for_selector("[data-testid=cart-subtotal]", timeout=20000)
    ok(p.get_by_test_id("cart-subtotal").inner_text() == "$60.80", "Shopify cart subtotal $60.80")
    ok(not tracks("InitiateCheckout"), "opening the cart sends no InitiateCheckout")
    # Start checkout; capture the handoff (the sandbox can't load Shopify's checkout itself).
    handoff = []
    ctx.route("https://cahsne-1g.myshopify.com/**", lambda r: (handoff.append(r.request.url), r.fulfill(status=200, content_type="text/html", body="<p>handoff</p>")))
    before = len(CALLS)
    p.get_by_role("button", name="Continue to Checkout").click(); p.wait_for_timeout(4000)
    ok(len(CALLS) == before, f"no site Meta call between the checkout click and Shopify's checkout ({CALLS[before:]})")
    ok(handoff and handoff[0].startswith("https://cahsne-1g.myshopify.com/cart/c/"), "checkout hands over to Shopify's hosted checkout URL")
    ok(not tracks("InitiateCheckout") and not tracks("Purchase"), "site sends no InitiateCheckout or Purchase (Shopify's Facebook & Instagram app sends those to the same dataset)")
    ok(len(tracks("PageView")) == 2 and not any(OLD in str(c) for c in allcalls()), f"one PageView per page (home, cart): {len(tracks('PageView'))}; old Pixel never used")
    ctx.close(); b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
