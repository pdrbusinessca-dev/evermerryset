# Size showcase, shared size selection, cart upsell and discount field (run against `next start -p 3100`).
from playwright.sync_api import sync_playwright
import json
B = "http://127.0.0.1:3100"
res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vw, vh in ((1440, 900), (1024, 768), (768, 1024), (430, 932), (390, 844), (375, 812)):
        ctx = b.new_context(viewport={"width": vw, "height": vh}, has_touch=vw < 1024)
        ctx.add_init_script(INIT)
        p = ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(B + "/", wait_until="networkidle")
        sec = p.get_by_test_id("size-showcase"); sec.scroll_into_view_if_needed(); p.wait_for_timeout(300)
        cards = p.get_by_test_id("showcase-size")
        ok(cards.count() == 2, f"{vw}px two size cards")
        txt = sec.inner_text()
        ok("$67.90" in txt and "$83.90" in txt and '47.2" × 47.2" × 72"' in txt and '53.1" × 53.1" × 84"' in txt, f"{vw}px prices and dimensions from the catalog")
        ok("350 pre-lit LED lights" in txt and "11 lighting modes" in txt and "for the Standard 6 ft tree" in txt, f"{vw}px benefits from confirmed specs, 6 ft note kept")
        # Mobile order: heading, photo, cards, benefits, CTA
        y = lambda sel: p.locator(sel).first.bounding_box()["y"]
        order = [y("#features-title"), y("[data-testid=size-showcase] .aspect-square"), y("[data-testid=showcase-size]"), y("[data-testid=showcase-benefits]"), y("[data-testid=choose-tree]")]
        if vw < 1024:
            ok(order == sorted(order), f"{vw}px mobile order heading → photo → sizes → benefits → CTA")
        else:
            img = p.locator("[data-testid=size-showcase] .aspect-square").first.bounding_box()
            card = cards.first.bounding_box()
            ok(card["x"] > img["x"] + img["width"], f"{vw}px photo left, sizes right")
        sizes = [cards.nth(i).bounding_box() for i in range(2)]
        ok(all(s["height"] >= 44 for s in sizes) and abs(sizes[0]["y"] - sizes[1]["y"]) < 1, f"{vw}px cards side by side, easy to tap")
        ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px no horizontal overflow")
        # Select 7 ft in the showcase -> the purchase selector and price follow
        cards.nth(1).click(); p.wait_for_timeout(250)
        offer_checked = p.evaluate("document.querySelector('#size-select input:checked')?.value")
        price = p.locator("#tree-price").inner_text()
        ok(cards.nth(1).get_attribute("data-selected") is not None and offer_checked == "7 ft" and "$83.90" in price, f"{vw}px 7 ft in showcase selects 7 ft in the purchase section ({offer_checked}, {price.splitlines()[0]})")
        ok("Large tree 7 ft, $83.90 CAD" in p.get_by_test_id("showcase-choice").inner_text(), f"{vw}px choice line follows")
        # CTA -> purchase selector, size kept, focus on the checked size
        p.get_by_test_id("choose-tree").click(); p.wait_for_timeout(1200)
        bx = p.locator("#size-select").bounding_box()
        focused = p.evaluate("document.activeElement && document.activeElement.value")
        ok(0 <= bx["y"] and bx["y"] + 40 <= vh and focused == "7 ft", f"{vw}px Choose Your Tree brings the real selector into view with 7 ft focused (y={bx['y']:.0f}, focus={focused})")
        # Add to cart from the purchase section -> 7 ft variant in cart
        p.locator("#offer [data-testid=purchase] button", has_text="Add to cart").first.click(); p.wait_for_timeout(400)
        cart = json.loads(p.evaluate("localStorage.getItem('em_cart_v1')"))
        ok(cart == [{"variantId": "local:premium-christmas-tree:7ft", "quantity": 1}], f"{vw}px cart holds the 7 ft variant {cart}")
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        # Selecting in the purchase section updates the showcase
        p.locator("#size-select label").first.click(); p.wait_for_timeout(200)
        ok(cards.nth(0).get_attribute("data-selected") is not None, f"{vw}px purchase-section choice updates the showcase")
        wa = p.get_by_test_id("showcase-whatsapp").get_attribute("href")
        ok(wa.startswith("https://wa.me/14377799662?text=") and "question%20about%20your%20Christmas%20trees%20and%20delivery" in wa, f"{vw}px WhatsApp size question link")
        # Thumbnails switch the visible photo
        thumbs = p.get_by_test_id("showcase-thumb")
        thumbs.nth(1).click(); p.wait_for_timeout(600)
        vis = p.evaluate("[...document.querySelectorAll('[data-testid=size-showcase] .aspect-square img')].map(i=>getComputedStyle(i).opacity)")
        ok(thumbs.count() == 4 and vis[1] == "1" and vis[0] == "0" and thumbs.nth(1).get_attribute("aria-pressed") == "true", f"{vw}px thumbnails switch the photo {vis}")
        ok(not errs, f"{vw}px no page errors {errs[:1]}")
        # ?size=7ft preselects
        p.goto(B + "/?size=7ft", wait_until="networkidle")
        ok(p.evaluate("document.querySelector('#size-select input:checked')?.value") == "7 ft", f"{vw}px ?size=7ft preselects the Large tree")
        # Cart page: reassurance, upsell, discount field
        p.goto(B + "/cart", wait_until="networkidle")
        body = p.locator("body").inner_text()
        ok("one step closer to bringing Christmas home" in body, f"{vw}px cart reassurance copy")
        up = p.get_by_test_id("cart-upsell")
        ok(up.count() == 1 and "Complete Your Christmas Look" in up.inner_text() and up.get_by_test_id("upsell-add").count() == 3 and "Pine" not in up.inner_text() and "LED String" not in up.inner_text() and "Red Velvet Christmas Tree Skirt" in up.inner_text(), f"{vw}px upsell lists the three accessories")
        up.get_by_test_id("upsell-add").first.click(); p.wait_for_timeout(300)
        cart = json.loads(p.evaluate("localStorage.getItem('em_cart_v1')"))
        ok(len(cart) == 2 and p.get_by_test_id("upsell-add").count() == 2, f"{vw}px one-click add puts the accessory in the cart")
        ok(p.get_by_test_id("discount-code").count() == 1 and p.get_by_test_id("first-order-offer").count() == 0, f"{vw}px discount field present; offer popup off until verified")
        ok("To be confirmed" not in body, f"{vw}px no placeholder text in the cart")
        ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px cart: no horizontal overflow")
        if vw in (1440, 390):
            p.goto(B + "/", wait_until="networkidle"); p.wait_for_timeout(200)
        ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
