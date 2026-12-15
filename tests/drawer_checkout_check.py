# Cart drawer "Checkout" goes straight to Shopify's hosted checkout with the same cart (owner, 14 Dec 2026 23:35).
# Never enters payment details or places an order. Run against `next start -p 3100` in Shopify mode.
import re
from playwright.sync_api import sync_playwright
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vw, vh, mobile in ((1440, 900, False), (390, 844, True)):
        ctx = b.new_context(viewport={"width": vw, "height": vh}, is_mobile=mobile, has_touch=mobile, ignore_https_errors=True); ctx.add_init_script(INIT)
        p = ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(B + "/", wait_until="networkidle")
        p.locator("#size-select label").nth(1).click()
        p.locator("#offer [data-testid=purchase] button", has_text=re.compile("Add to cart|Adding")).first.click()
        drawer = p.locator("[role=dialog][aria-labelledby=drawer-title]"); drawer.wait_for(timeout=20000); p.wait_for_timeout(800)
        ok(drawer.get_by_text("Review order and check out").count() == 0, f"{vw}px drawer: no extra review step")
        sub = drawer.inner_text()
        handoff, cart_page = [], []
        def capture(route):
            handoff.append(route.request.url); route.fulfill(status=200, content_type="text/html", body="<p>captured</p>")
        p.route(re.compile(r"https://(cahsne-1g\.myshopify\.com|checkout\.evermerry\.ca)/.*"), capture)
        p.on("framenavigated", lambda f: cart_page.append(f.url) if f == p.main_frame and f.url.rstrip("/").endswith("/cart") else None)
        drawer.get_by_test_id("drawer-checkout").click(); p.wait_for_timeout(8000)
        url = handoff[0] if handoff else ""
        ok(re.match(r"https://(cahsne-1g\.myshopify\.com|checkout\.evermerry\.ca)/cart/c/", url) is not None, f"{vw}px drawer Checkout opens Shopify checkout directly ({url[:60]})")
        ok(not cart_page, f"{vw}px never passes through the /cart review page")
        ok("$47.90" in sub, f"{vw}px drawer showed the 7 ft tree at $47.90 before handoff")
        ok(not errs or all("shopify" in e.lower() for e in errs), f"{vw}px no site errors {errs[:2]}")
        ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
