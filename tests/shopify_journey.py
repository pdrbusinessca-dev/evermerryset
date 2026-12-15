# Real Shopify journey (needs Shopify configured; run against `next start -p 3100` built with the Storefront token).
# Creates real Shopify carts and opens Shopify's hosted checkout; never enters payment details or places an order.
from playwright.sync_api import sync_playwright
import os, re
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
money = lambda t: re.sub(r"\s", "", t)
with sync_playwright() as pw:
    b = pw.chromium.launch(proxy={"server": proxy, "bypass": "127.0.0.1,localhost"} if proxy else None)
    def page(vw=1440, vh=900, mobile=False):
        ctx = b.new_context(viewport={"width": vw, "height": vh}, is_mobile=mobile, has_touch=mobile, ignore_https_errors=True)
        ctx.add_init_script(INIT)
        p = ctx.new_page(); p.errs = []
        p.on("pageerror", lambda e: p.errs.append(str(e)))
        return ctx, p
    def add_from_offer(p, size_index, accessories=()):
        p.goto(B + "/", wait_until="networkidle")
        p.locator("#size-select label").nth(size_index).click()
        for a in accessories:
            p.locator(f"[data-accessory={a}]").click(force=True)
        btn = p.locator("#offer [data-testid=purchase] button", has_text=re.compile("Add to cart|Adding"))
        btn.first.click()
        p.wait_for_selector("[role=dialog][aria-labelledby=drawer-title]", timeout=20000)
        p.wait_for_timeout(500)
    # Offer content from Shopify
    ctx, p = page()
    p.goto(B + "/", wait_until="networkidle")
    accs = p.locator("#offer [data-accessory]")
    names = [accs.nth(i).get_attribute("data-accessory") for i in range(accs.count())]
    ok(names == ["christmas-ornament-set", "illuminated-christmas-tree-star-topper", "red-velvet-christmas-tree-skirt"], f"accessories from Shopify in the site's order, skirt third, no LED lights or pine cones: {names}")
    skirt = p.locator("#offer [data-accessory=red-velvet-christmas-tree-skirt]")
    ok("$9.90" in skirt.inner_text() and "Red Velvet Christmas Tree Skirt" in skirt.inner_text(), "skirt card: name and Shopify price $9.90")
    simg = skirt.locator("img")
    ok(simg.count() == 1 and simg.evaluate("i => i.complete && i.naturalWidth > 0") and "red-velvet-christmas-tree-skirt.jpg" in (simg.get_attribute("src") or ""), f"skirt card shows its photo: {(simg.get_attribute('src') or '')[:90]}")
    star_img = p.locator("#offer [data-accessory=illuminated-christmas-tree-star-topper] img")
    ok(star_img.count() == 1, "star topper shows its photo in Shopify mode (handle alias)")
    ok(not p.locator("#offer [data-accessory]").nth(2).locator("input").is_checked(), "skirt not preselected")
    p.locator("#size-select label").nth(1).click(); p.wait_for_timeout(200)
    ok("$47.90" in p.locator("#tree-price").inner_text(), "7 ft price from Shopify $47.90")
    p.locator("#size-select label").nth(0).click(); p.wait_for_timeout(200)
    ok("$43.90" in p.locator("#tree-price").inner_text(), "6 ft price from Shopify $43.90")
    ok(p.get_by_test_id("tax-note").inner_text().strip() == "Prices exclude applicable taxes. Taxes are calculated at checkout.", "prices shown before taxes, with the tax note")
    acc = p.locator("#offer").inner_text()
    ok("$16.90" in acc and "$14.90" in acc and "$9.90" in acc, "accessory prices unchanged: ornament set $16.90, star topper $14.90, skirt $9.90")
    ok("Safe and secure checkout with Shop Pay." in p.locator("[data-testid=trust-bar]").inner_text(), "trust row names Shop Pay (Shopify reports it enabled)")
    ctx.close()
    # Subtotals, each in a fresh Shopify cart
    cases = [("6 ft", 0, (), "$43.90"), ("7 ft", 1, (), "$47.90"), ("6 ft + ornament set", 0, ("christmas-ornament-set",), "$60.80"),
             ("6 ft + star topper", 0, ("illuminated-christmas-tree-star-topper",), "$58.80"),
             ("6 ft + both accessories", 0, ("christmas-ornament-set", "illuminated-christmas-tree-star-topper"), "$75.70"),
             ("7 ft + ornament set", 1, ("christmas-ornament-set",), "$64.80"), ("7 ft + star topper", 1, ("illuminated-christmas-tree-star-topper",), "$62.80"),
             ("6 ft + tree skirt", 0, ("red-velvet-christmas-tree-skirt",), "$53.80"),
             ("6 ft + all three accessories", 0, ("christmas-ornament-set", "illuminated-christmas-tree-star-topper", "red-velvet-christmas-tree-skirt"), "$85.60"),
             ("7 ft + all three accessories", 1, ("christmas-ornament-set", "illuminated-christmas-tree-star-topper", "red-velvet-christmas-tree-skirt"), "$89.60"),
             ("7 ft + both accessories", 1, ("christmas-ornament-set", "illuminated-christmas-tree-star-topper"), "$79.70")]
    for name, size, accessories, want in cases:
        ctx, p = page()
        add_from_offer(p, size, accessories)
        cookie = [c for c in ctx.cookies() if c["name"] == "em_cart"]
        p.goto(B + "/cart", wait_until="networkidle"); p.wait_for_selector("[data-testid=cart-subtotal]", timeout=20000)
        got = p.get_by_test_id("cart-subtotal").inner_text()
        ok(got == want and cookie and cookie[0]["httpOnly"], f"{name}: Shopify cart subtotal {got} (expected {want}); cart id in httpOnly cookie")
        ctx.close()
    # Full journey on desktop and phone
    for vw, vh, mobile in ((1440, 900, False), (390, 844, True)):
        tag = f"{vw}px"
        ctx, p = page(vw, vh, mobile)
        add_from_offer(p, 0)
        p.goto(B + "/cart", wait_until="networkidle"); p.wait_for_selector("[data-testid=cart-subtotal]", timeout=20000)
        sub = lambda: p.get_by_test_id("cart-subtotal").inner_text()
        def settle():
            p.wait_for_timeout(300); p.wait_for_function("!document.querySelector('[aria-busy=true]')", timeout=20000); p.wait_for_timeout(300)
        p.get_by_test_id("upsell-add").first.click(); settle()
        ok(sub() == "$60.80", f"{tag} upsell adds the ornament set through Shopify: {sub()}")
        ok(p.get_by_test_id("upsell-note").is_visible() and "added to your cart." in p.get_by_test_id("upsell-note").inner_text() and p.get_by_test_id("upsell-add").count() == 2, f"{tag} visible confirmation; added accessory no longer offered")
        p.get_by_test_id("upsell-add").first.click(); settle()
        ok(sub() == "$75.70" and p.get_by_test_id("upsell-add").count() == 1 and "Red Velvet Christmas Tree Skirt" in p.get_by_test_id("cart-upsell").inner_text(), f"{tag} star topper added: {sub()}; skirt still offered")
        p.get_by_test_id("upsell-add").first.click(); settle()
        ok(sub() == "$85.60" and p.get_by_test_id("cart-upsell").count() == 0, f"{tag} tree skirt added through Shopify: {sub()}, upsell gone")
        p.reload(wait_until="networkidle"); p.wait_for_selector("[data-testid=cart-subtotal]", timeout=20000)
        ok(sub() == "$85.60", f"{tag} cart persists after reload (Shopify cart via cookie): {sub()}")
        tree = p.locator("li[data-line=tree]")
        tree.get_by_role("button", name="Increase quantity").click(); settle()
        ok(sub() == "$129.50", f"{tag} quantity 2 × 6 ft: {sub()} (expected $129.50)")
        tree.get_by_role("button", name="Decrease quantity").click(); settle()
        sk = p.locator("li[data-line=accessory]", has_text="Red Velvet Christmas Tree Skirt")
        sk.get_by_role("button", name="Increase quantity").click(); settle()
        ok(sub() == "$95.50", f"{tag} skirt quantity 2 through Shopify: {sub()} (expected $95.50)")
        sk.get_by_role("button", name=re.compile("^Remove")).click(); settle()
        ok(sub() == "$75.70" and p.get_by_test_id("upsell-add").count() == 1, f"{tag} skirt removed: {sub()}, offered again")
        p.locator("li[data-line=accessory]", has_text="Christmas Ornament Set").get_by_role("button", name=re.compile("^Remove")).click(); settle()
        ok(sub() == "$58.80" and p.locator("li[data-line]").count() == 2, f"{tag} remove ornament set: {sub()}")
        code = p.get_by_test_id("discount-code")
        code.fill("NOTACODE"); p.get_by_test_id("discount-apply").click(); settle()
        ok("can't be applied" in p.get_by_test_id("discount-rejected").inner_text(), f"{tag} invalid code is reported, not applied")
        code.fill("MERRY5"); p.get_by_test_id("discount-apply").click(); settle()
        disc = p.get_by_test_id("cart-discount").inner_text() if p.get_by_test_id("cart-discount").count() else ""
        total = p.get_by_test_id("cart-total").inner_text() if p.get_by_test_id("cart-total").count() else ""
        ok(disc == "−$2.94" and total == "$55.86", f"{tag} MERRY5 from Shopify: discount {disc}, after discount {total} (5% of $58.80)")
        # The sandbox can't follow Shopify's redirect chain (shop.app), so capture the handoff URL and check it in a real browser.
        handoff = []
        def capture(route):
            handoff.append(route.request.url)
            route.fulfill(status=200, content_type="text/html", body="<p>captured</p>")
        p.route(re.compile(r"https://(cahsne-1g\.myshopify\.com|checkout\.evermerry\.ca)/.*"), capture)
        p.get_by_test_id("checkout").click()
        p.wait_for_timeout(8000)
        url = handoff[0] if handoff else ""
        ok(re.match(r"https://(cahsne-1g\.myshopify\.com|checkout\.evermerry\.ca)/cart/c/", url) is not None, f"{tag} checkout hands over to Shopify's own checkout URL")
        with open(f"/tmp/sf/handoff-{vw}.txt", "w") as fh:
            fh.write(url)
        ok(not p.errs or all("myshopify" in e or "shopify" in e.lower() for e in p.errs), f"{tag} no site errors {p.errs[:3]}")
        ctx.close()
    # 6 ft + tree skirt: read the cart back from Shopify's API, then hand over to checkout.
    import json, ssl, urllib.parse, urllib.request
    ctx, p = page()
    add_from_offer(p, 0, ("red-velvet-christmas-tree-skirt",))
    p.goto(B + "/cart", wait_until="networkidle"); p.wait_for_selector("[data-testid=cart-subtotal]", timeout=20000)
    ok(p.get_by_test_id("cart-subtotal").inner_text() == "$53.80", f"6 ft + skirt cart page subtotal {p.get_by_test_id('cart-subtotal').inner_text()}")
    cid = urllib.parse.unquote([c for c in ctx.cookies() if c["name"] == "em_cart"][0]["value"])
    api = f"https://{os.environ['SHOPIFY_STORE_DOMAIN']}/api/{os.environ['SHOPIFY_API_VERSION']}/graphql.json"
    q = {"query": "query($id:ID!){cart(id:$id){cost{subtotalAmount{amount currencyCode}} lines(first:10){nodes{quantity cost{amountPerQuantity{amount currencyCode}} merchandise{... on ProductVariant{id product{title}}}}}}}", "variables": {"id": cid}}
    req = urllib.request.Request(api, json.dumps(q).encode(), {"Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": os.environ["SHOPIFY_STOREFRONT_ACCESS_TOKEN"]})
    cart = json.load(urllib.request.urlopen(req, context=ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt"), timeout=30))["data"]["cart"]
    lines = {l["merchandise"]["product"]["title"]: (l["merchandise"]["id"], l["cost"]["amountPerQuantity"]["amount"], l["quantity"]) for l in cart["lines"]["nodes"]}
    ok(lines.get("Red Velvet Christmas Tree Skirt") == ("gid://shopify/ProductVariant/69728954712288", "9.9", 1), f"Shopify's cart line: skirt variant 69728954712288 at 9.90 × 1 {lines.get('Red Velvet Christmas Tree Skirt')}")
    ok(cart["cost"]["subtotalAmount"] == {"amount": "53.8", "currencyCode": "CAD"}, f"Shopify's cart subtotal {cart['cost']['subtotalAmount']}")
    handoff = []
    p.route(re.compile(r"https://(cahsne-1g\.myshopify\.com|checkout\.evermerry\.ca)/.*"), lambda r: (handoff.append(r.request.url), r.fulfill(status=200, content_type="text/html", body="<p>captured</p>")))
    p.get_by_test_id("checkout").click(); p.wait_for_timeout(8000)
    ok(handoff and re.match(r"https://(cahsne-1g\.myshopify\.com|checkout\.evermerry\.ca)/cart/c/", handoff[0]) is not None, "6 ft + skirt: checkout hands over to Shopify")
    with open("/tmp/sf/handoff-skirt.txt", "w") as fh:
        fh.write(handoff[0] if handoff else "")
    ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
