# First-order offer popup behaviour. Needs a build with NEXT_PUBLIC_FIRST_ORDER_OFFER=verified.
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3100"; res=[]
def ok(c,m): res.append(("PASS " if c else "FAIL ")+m)
CONSENT="if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
EXIT="document.dispatchEvent(new MouseEvent('mouseout',{clientY:-2,relatedTarget:null,bubbles:true}))"
with sync_playwright() as pw:
    b=pw.chromium.launch()
    # Desktop: exit intent only after the minimum time; once per browser
    ctx=b.new_context(viewport={"width":1440,"height":900}); ctx.add_init_script(CONSENT)
    p=ctx.new_page(); p.clock.install(); p.goto(B+"/",wait_until="networkidle")
    p.evaluate(EXIT); p.wait_for_timeout(200)
    ok(p.get_by_test_id("first-order-offer").count()==0, "desktop: no popup on arrival, even on exit intent")
    p.clock.fast_forward(30000); p.wait_for_timeout(100)
    ok(p.get_by_test_id("first-order-offer").count()==0, "desktop: no popup from time alone")
    p.evaluate(EXIT); p.wait_for_timeout(300)
    d=p.get_by_test_id("first-order-offer")
    ok(d.count()==1 and "A Little Something for Your Christmas" in d.inner_text() and "GET MY 5% OFF" in d.inner_text(), "desktop: exit intent after 30s shows the offer")
    ok(p.evaluate("document.activeElement.getAttribute('aria-label')")=="Close", "desktop: focus on the close button")
    p.get_by_test_id("offer-claim").click(); p.wait_for_timeout(200)
    ok(p.get_by_test_id("offer-code").inner_text()=="MERRY5" and p.evaluate("sessionStorage.getItem('em_discount_v1')")=="MERRY5", "desktop: claiming shows MERRY5 and saves it for the cart")
    p.keyboard.press("Escape"); p.wait_for_timeout(200)
    ok(d.count()==0, "desktop: Escape closes")
    p.evaluate("localStorage.setItem('em_cart_v1', JSON.stringify([{variantId:'local:premium-christmas-tree:6ft',quantity:1}]))")
    p.goto(B+"/cart",wait_until="networkidle")
    ok(p.get_by_test_id("discount-code").input_value()=="MERRY5", "desktop: cart pre-fills the claimed code")
    p.goto(B+"/",wait_until="networkidle"); p.clock.fast_forward(60000); p.evaluate(EXIT); p.wait_for_timeout(300)
    ok(p.get_by_test_id("first-order-offer").count()==0, "desktop: never shown twice")
    ctx.close()
    # Desktop: not while the cookie choice is pending
    ctx=b.new_context(viewport={"width":1440,"height":900})
    p=ctx.new_page(); p.clock.install(); p.goto(B+"/",wait_until="networkidle"); p.clock.fast_forward(30000); p.evaluate(EXIT); p.wait_for_timeout(300)
    ok(p.get_by_test_id("first-order-offer").count()==0, "desktop: not shown over the cookie banner")
    ctx.close()
    # Mobile: delay + scroll depth; close button
    ctx=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True); ctx.add_init_script(CONSENT)
    p=ctx.new_page(); p.clock.install(); p.goto(B+"/",wait_until="networkidle")
    p.clock.fast_forward(60000); p.wait_for_timeout(200)
    ok(p.get_by_test_id("first-order-offer").count()==0, "mobile: waiting alone (no scrolling) does not trigger it")
    p.evaluate("window.scrollTo(0, document.documentElement.scrollHeight*0.6)"); p.clock.fast_forward(3000); p.wait_for_timeout(300)
    d=p.get_by_test_id("first-order-offer")
    ok(d.count()==1, "mobile: shown after the delay once the visitor has scrolled")
    bx=p.locator("[data-testid=first-order-offer] [role=dialog]").bounding_box()
    ok(bx["x"]>=0 and bx["x"]+bx["width"]<=390 and bx["y"]+bx["height"]<=844, "mobile: fits the screen")
    d.get_by_role("button",name="Close",exact=True).click(); p.wait_for_timeout(200)
    ok(d.count()==0, "mobile: close button works")
    ok(p.evaluate("localStorage.getItem('em_offer_seen_v1')") is not None, "mobile: exposure remembered")
    ctx.close()
    # Never on the cart page
    ctx=b.new_context(viewport={"width":1440,"height":900}); ctx.add_init_script(CONSENT)
    p=ctx.new_page(); p.clock.install(); p.goto(B+"/cart",wait_until="networkidle"); p.clock.fast_forward(40000); p.evaluate(EXIT); p.wait_for_timeout(300)
    ok(p.get_by_test_id("first-order-offer").count()==0, "never on the cart page")
    ctx.close(); b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res),"failures")
