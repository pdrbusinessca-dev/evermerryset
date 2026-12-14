# Final polish: footer glass layout, social metadata, cart polish (run against `next start -p 3100`, local mode).
from playwright.sync_api import sync_playwright
import json, re, urllib.request
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
T6, T7 = "local:premium-christmas-tree:6ft", "local:premium-christmas-tree:7ft"
ORN, STAR = "local:christmas-ornament-set:default", "local:illuminated-star-tree-topper:default"
SKIRT = "local:red-velvet-christmas-tree-skirt:default"
WIDTHS = ((1440, 900), (1024, 768), (768, 1024), (430, 932), (390, 844), (375, 812))

# 1. Social metadata in the raw HTML (no JavaScript).
def meta(html, attr, key):
    m = re.search(rf'<meta {attr}="{re.escape(key)}" content="([^"]*)"', html); return m and m.group(1).replace("&amp;", "&")
TITLE = "EverMerry | Bring the Magic of Christmas Home"
DESC = "Find your perfect Christmas tree at EverMerry. Explore beautiful Christmas trees, convenient delivery across Toronto and the GTA, and accessories to make your home feel magical."
for path, title in (("/", TITLE), ("/delivery", "Delivery | EverMerry"), ("/faq", "FAQ | EverMerry"), ("/contact", "Contact | EverMerry"), ("/policies/shipping", None)):
    html = urllib.request.urlopen(B + path).read().decode()
    t = re.search(r"<title>([^<]*)</title>", html).group(1).replace("&amp;", "&")
    og_img = meta(html, "property", "og:image"); tw_img = meta(html, "name", "twitter:image")
    canon = re.search(r'<link rel="canonical" href="([^"]+)"', html)
    if title: ok(t == title, f"{path} <title> {t!r}")
    else: ok(t.endswith("| EverMerry") and t != TITLE, f"{path} page title {t!r}")
    ok(meta(html, "property", "og:title") == t and meta(html, "name", "twitter:title") == t, f"{path} og:title and twitter:title match the page title")
    if path == "/": ok(meta(html, "name", "description") == DESC and meta(html, "property", "og:description") == DESC and meta(html, "name", "twitter:description") == DESC, "/ description, og:description, twitter:description are the brief's text")
    ok(og_img == "https://evermerry.ca/images/social/evermerry-share.jpg" and tw_img == og_img, f"{path} og:image and twitter:image absolute HTTPS: {og_img}")
    ok(meta(html, "property", "og:image:width") == "1200" and meta(html, "property", "og:image:height") == "630" and bool(meta(html, "property", "og:image:alt")) and bool(meta(html, "name", "twitter:image:alt")), f"{path} image size 1200×630 and alt text")
    ok(meta(html, "name", "twitter:card") == "summary_large_image" and meta(html, "property", "og:type") == "website" and meta(html, "property", "og:site_name") == "EverMerry", f"{path} card, type, site name")
    ok(bool(canon) and canon.group(1).startswith("https://evermerry.ca") and meta(html, "property", "og:url") == canon.group(1), f"{path} canonical and og:url: {canon and canon.group(1)}")
img = urllib.request.urlopen(B + "/images/social/evermerry-share.jpg")
ok(img.status == 200 and img.headers["content-type"] == "image/jpeg", "share image is served as JPEG")

with sync_playwright() as pw:
    b = pw.chromium.launch()
    # 2. Footer at six widths.
    for vw, vh in WIDTHS:
        ctx = b.new_context(viewport={"width": vw, "height": vh}); ctx.add_init_script(INIT)
        p = ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(B + "/faq", wait_until="networkidle")
        f = p.get_by_test_id("site-footer"); f.scroll_into_view_if_needed(); p.evaluate("scrollTo(0, document.body.scrollHeight)"); p.wait_for_timeout(400)
        store = f.get_by_role("navigation", name="Store"); pol = f.get_by_role("navigation", name="Policies")
        hrefs = [a.get_attribute("href") for a in f.locator("a.ftr-link").all()]
        ok(hrefs == ["/#offer", "/delivery", "/faq", "/contact", "/policies/shipping", "/policies/returns", "/policies/cancellation", "/policies/purchase-terms", "/policies/terms", "/policies/privacy", "/policies/cookies"], f"{vw}px footer keeps every link and destination")
        ok(store.count() == 1 and pol.count() == 1 and pol.get_by_role("button", name="Cookie preferences").count() == 1, f"{vw}px Store and Policies groups, Cookie preferences button")
        txt = f.inner_text()
        ok("Make Every Season Special." in txt and "Toronto, Ontario, Canada. Prices in CAD." in txt and f.get_by_role("img", name="EverMerry Canada").count() == 1, f"{vw}px brand area: logo, tagline, market line")
        styles = p.evaluate("""() => { const q = s => getComputedStyle(document.querySelector(s));
            return { panel: q('.ftr-panel').backdropFilter || q('.ftr-panel').webkitBackdropFilter, brand: q('.ftr-brand').backgroundColor, radius: q('.ftr-link').borderRadius, color: q('.ftr-link').color, h: document.querySelector('.ftr-link').getBoundingClientRect().height } }""")
        ok("blur" in styles["panel"] and styles["radius"].startswith("9999") and styles["color"] == "rgb(29, 74, 58)" and styles["h"] >= 44, f"{vw}px frosted panels, pill links 44px+, forest text {styles}")
        # Pills don't overlap each other, and nothing overflows.
        boxes = [a.bounding_box() for a in f.locator(".ftr-link").all()]
        overlap = any(a is not b2 and not (a["x"] + a["width"] <= b2["x"] + 0.5 or b2["x"] + b2["width"] <= a["x"] + 0.5 or a["y"] + a["height"] <= b2["y"] + 0.5 or b2["y"] + b2["height"] <= a["y"] + 0.5) for i, a in enumerate(boxes) for b2 in boxes[i + 1:])
        ok(not overlap, f"{vw}px footer pills don't overlap")
        ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px no horizontal overflow")
        # WhatsApp button never covers a footer link at the bottom of the page.
        wa = p.locator(".wa-wrap button").first.bounding_box()
        hit = [bx for bx in boxes if wa and not (bx["x"] + bx["width"] <= wa["x"] or wa["x"] + wa["width"] <= bx["x"] or bx["y"] + bx["height"] <= wa["y"] or wa["y"] + wa["height"] <= bx["y"])]
        ok(wa is not None and not hit, f"{vw}px WhatsApp button clear of every footer link")
        # Layout: phones stack, tablets put Store beside Policies, desktop puts all three in one row.
        bb = f.get_by_test_id("footer-brand").bounding_box(); sb = store.bounding_box(); pb = pol.bounding_box()
        if vw >= 1024: ok(abs(bb["y"] - sb["y"]) < 2 and abs(sb["y"] - pb["y"]) < 2, f"{vw}px brand, Store, Policies in one row")
        elif vw >= 640: ok(sb["y"] > bb["y"] + bb["height"] - 1 and abs(sb["y"] - pb["y"]) < 2, f"{vw}px brand above, Store beside Policies")
        else: ok(sb["y"] > bb["y"] + bb["height"] - 1 and pb["y"] > sb["y"] + sb["height"] - 1, f"{vw}px brand, Store, Policies stacked")
        # Keyboard focus is visible on a pill.
        f.locator(".ftr-link").first.focus(); p.keyboard.press("Tab"); p.keyboard.press("Shift+Tab")
        ok(p.evaluate("(() => { const s = getComputedStyle(document.activeElement); return document.activeElement.classList.contains('ftr-link') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 })()"), f"{vw}px visible keyboard focus on footer links")
        if vw in (1440, 768, 390): f.screenshot(path=f"tests/screenshots/footer-{vw}.png")
        ok(not errs, f"{vw}px no page errors {errs[:1]}")
        ctx.close()
    # Reduced motion: no transitions on the pills.
    ctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); ctx.add_init_script(INIT); p = ctx.new_page(); p.goto(B + "/faq")
    ok(max(float(d.strip().rstrip("s") or 0) for d in p.evaluate("getComputedStyle(document.querySelector('.ftr-link')).transitionDuration").split(",")) < 0.01, "reduced motion: footer pills don't animate"); ctx.close()

    # 3. Cart polish.
    def cart_page(vw, vh, lines):
        ctx = b.new_context(viewport={"width": vw, "height": vh})
        ctx.add_init_script(INIT + f";if (window===window.top && !sessionStorage.getItem('seeded')) {{ localStorage.setItem('em_cart_v1', {json.dumps(json.dumps(lines))}); sessionStorage.setItem('seeded','1') }}")
        p = ctx.new_page(); p.goto(B + "/cart", wait_until="networkidle"); p.wait_for_timeout(250); return ctx, p
    sub = lambda p: p.get_by_test_id("cart-subtotal").inner_text()
    for lines, want, label in (([{"variantId": T6, "quantity": 1}], "$43.90", "6 ft"), ([{"variantId": T7, "quantity": 1}], "$47.90", "7 ft"),
                               ([{"variantId": T6, "quantity": 1}, {"variantId": ORN, "quantity": 1}], "$60.80", "6 ft + ornament set"),
                               ([{"variantId": T6, "quantity": 1}, {"variantId": ORN, "quantity": 1}, {"variantId": STAR, "quantity": 1}], "$75.70", "6 ft + both accessories"),
                               ([{"variantId": T7, "quantity": 1}, {"variantId": ORN, "quantity": 1}, {"variantId": STAR, "quantity": 1}], "$79.70", "7 ft + ornaments + star"),
                               ([{"variantId": T6, "quantity": 1}, {"variantId": SKIRT, "quantity": 1}], "$53.80", "6 ft + tree skirt"),
                               ([{"variantId": T6, "quantity": 1}, {"variantId": SKIRT, "quantity": 3}], "$73.60", "6 ft + 3 tree skirts"),
                               ([{"variantId": T6, "quantity": 1}, {"variantId": ORN, "quantity": 1}, {"variantId": STAR, "quantity": 1}, {"variantId": SKIRT, "quantity": 1}], "$85.60", "6 ft + all three accessories"),
                               ([{"variantId": T7, "quantity": 1}, {"variantId": ORN, "quantity": 1}, {"variantId": STAR, "quantity": 1}, {"variantId": SKIRT, "quantity": 1}], "$89.60", "7 ft + all three accessories")):
        ctx, p = cart_page(1440, 900, lines); ok(sub(p) == want, f"cart {label}: subtotal {sub(p)}"); ctx.close()
    for vw, vh in WIDTHS:
        ctx, p = cart_page(vw, vh, [{"variantId": T6, "quantity": 1}])
        body = p.locator("main").inner_text()
        up = p.get_by_test_id("cart-upsell")
        ok("Complete Your Christmas Look" in up.inner_text() and "Add the finishing touches to your Christmas tree." in up.inner_text() and up.get_by_test_id("upsell-add").count() == 3, f"{vw}px upsell heading, copy, three accessories")
        names = [n.strip() for n in up.locator("li .font-semibold.text-ink").all_inner_texts()]
        ok(names == ["Christmas Ornament Set", "Illuminated Christmas Tree Star Topper", "Red Velvet Christmas Tree Skirt"] and "$9.90" in up.inner_text(), f"{vw}px upsell order and skirt price: {names}")
        sk = up.locator("li", has_text="Red Velvet Christmas Tree Skirt").locator("img")
        ok(sk.count() == 1 and "red-velvet-christmas-tree-skirt.jpg" in (sk.get_attribute("src") or "") and sk.evaluate("i => i.complete && i.naturalWidth > 0"), f"{vw}px skirt shows its own photo")
        ok("LED" not in up.inner_text() and "Pine" not in up.inner_text() and "Bundle" not in body, f"{vw}px no LED lights or pine cone upsell, no bundle")
        btn = p.get_by_role("button", name="Continue to Checkout")
        ok(btn.count() == 1 and p.get_by_test_id("checkout-secure").inner_text().strip() == "Secure checkout powered by Shopify." and btn.get_attribute("aria-describedby") == "checkout-secure", f"{vw}px CTA and the Shopify line beneath it")
        sb, cb = btn.bounding_box(), p.get_by_test_id("checkout-secure").bounding_box()
        ok(cb["y"] >= sb["y"] + sb["height"] - 1, f"{vw}px secure line sits under the CTA")
        ok(p.get_by_test_id("cart-charges-note").inner_text().strip() == "Shipping and applicable taxes are calculated at checkout.", f"{vw}px charges note")
        dn = p.get_by_test_id("cart-delivery-note").inner_text()
        ok("Express Local Delivery ($12.00): order before 12:00 PM (Toronto time) for delivery by 8:00 PM the same day." in dn and "Ordering at or after 12:00 PM (Toronto time)? Your Express delivery arrives by 12:00 PM the following day." in dn and "calendar days" not in dn and "Your delivery option and cost are confirmed at checkout." in dn and p.get_by_test_id("cart-delivery-note").locator("input,select,[role=radio]").count() == 0, f"{vw}px delivery explanation, no selector")
        # Double click adds once; the confirmation shows and takes focus; the added item is no longer offered.
        first = up.get_by_test_id("upsell-add").first; name = first.inner_text()
        first.dblclick(); p.wait_for_timeout(500)
        cart = json.loads(p.evaluate("localStorage.getItem('em_cart_v1')"))
        ok(len(cart) == 2 and all(l["quantity"] == 1 for l in cart), f"{vw}px double click adds the accessory once {cart}")
        note = p.get_by_test_id("upsell-note")
        ok(note.is_visible() and "added to your cart." in note.inner_text() and p.evaluate("document.activeElement?.dataset.testid") == "upsell-note", f"{vw}px visible confirmation, focused: {note.inner_text()!r}")
        ok(p.get_by_test_id("upsell-add").count() == 2, f"{vw}px accessory in the cart is no longer offered")
        # Keyboard: Tab to the remaining Add button and press Enter.
        for _ in range(2):
            p.get_by_test_id("upsell-add").first.focus(); p.keyboard.press("Enter"); p.wait_for_timeout(500)
        cart = json.loads(p.evaluate("localStorage.getItem('em_cart_v1')"))
        ok(len(cart) == 4 and p.get_by_test_id("cart-upsell").count() == 0 and note.is_visible() and sub(p) == "$85.60", f"{vw}px keyboard adds: all three accessories, upsell gone, confirmation kept, {sub(p)}")
        # The skirt is its own line: quantity up, then removed.
        skl = p.locator("li[data-line]", has_text="Red Velvet Christmas Tree Skirt")
        skl.get_by_role("button", name="Increase quantity").click(); p.wait_for_timeout(300)
        ok(sub(p) == "$95.50", f"{vw}px skirt quantity 2: {sub(p)}")
        skl.get_by_role("button", name="Remove").click(); p.wait_for_timeout(400)
        ok(sub(p) == "$75.70" and p.get_by_test_id("upsell-add").count() == 1, f"{vw}px skirt removed: {sub(p)}, offered again")
        ok(not p.get_by_test_id("upsell-note").is_visible() or "Red Velvet" not in p.get_by_test_id("upsell-note").inner_text(), f"{vw}px no stale 'added' message for the removed skirt")
        ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px cart: no horizontal overflow")
        if vw in (1440, 390):
            p.evaluate("scrollTo(0,0)"); p.screenshot(path=f"tests/screenshots/cart-polish-{vw}.png", full_page=True)
        ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
