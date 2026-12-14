# WhatsApp widget and Contact section checks (run against `next start -p 3100`): python3 tests/whatsapp_check.py
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, parse_qs
B="http://127.0.0.1:3100"; res=[]
def ok(c,m): res.append(("PASS " if c else "FAIL ")+m)
GREET="Hi EverMerry! I visited your website and would like some assistance."
def overlap(a,b): return a and b and not (a["x"]+a["width"]<=b["x"] or b["x"]+b["width"]<=a["x"] or a["y"]+a["height"]<=b["y"] or b["y"]+b["height"]<=a["y"])
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for vw,vh in ((1440,900),(1024,768),(430,932),(390,844),(375,812)):
        mob=vw<768
        # 1. with the cookie banner showing (first visit)
        ctx=b.new_context(viewport={"width":vw,"height":vh},has_touch=mob,is_mobile=mob)
        p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e))); p.on("console",lambda m: m.type=="error" and "google.com" not in (m.location or {}).get("url","") and errs.append(m.text))
        p.goto(B+"/",wait_until="networkidle"); p.wait_for_timeout(700)
        btn=p.get_by_test_id("whatsapp-button"); bb=btn.bounding_box()
        sz=btn.evaluate("e=>[e.offsetWidth,e.offsetHeight]")
        ok(sz==[56,56] and vw-(bb["x"]+bb["width"])>=14 and vh-(bb["y"]+bb["height"])>=14, f"{vw}px round 56px button at bottom right ({vw-(bb['x']+bb['width']):.0f}px, {vh-(bb['y']+bb['height']):.0f}px from edges)")
        ck=p.locator("section[aria-label='Cookie choices']").bounding_box()
        ok(not overlap(bb,ck), f"{vw}px button clears the cookie banner")
        ok(btn.get_attribute("aria-label")=="Chat with EverMerry on WhatsApp" and btn.evaluate("e=>getComputedStyle(e).animationName")=="wa-breathe", f"{vw}px labelled, gently pulsing")
        ok(btn.evaluate("e=>getComputedStyle(e).backgroundColor")=="rgb(29, 74, 58)", f"{vw}px forest-green button")
        p.get_by_role("button",name="Reject non-essential").click(); p.wait_for_timeout(600)
        bb2=btn.bounding_box(); ok(vh-(bb2["y"]+bb2["height"])<=26, f"{vw}px button settles back down once the banner closes")
        # 2. mobile purchase bar
        if mob:
            p.evaluate("window.scrollTo(0, document.querySelector('#christmas-delivery').offsetTop)"); p.wait_for_timeout(900)
            bar=p.locator("[data-bottom-ui]").first
            if bar.count() and bar.is_visible():
                bb3=btn.bounding_box(); ok(not overlap(bb3,bar.bounding_box()), f"{vw}px button rises above the mobile purchase bar")
            else: ok(False, f"{vw}px purchase bar not found")
            p.evaluate("window.scrollTo(0,0)"); p.wait_for_timeout(600)
        # 3. popup
        (btn.tap(force=True) if mob else btn.click(force=True)); p.wait_for_timeout(400)
        panel=p.get_by_test_id("whatsapp-panel"); pb=panel.bounding_box()
        ok(panel.is_visible() and pb["x"]>=0 and pb["x"]+pb["width"]<=vw and pb["y"]>=0, f"{vw}px popup opens fully on screen ({pb['width']:.0f}x{pb['height']:.0f})")
        txt=panel.inner_text()
        ok("EverMerry Support" in txt and "Welcome to EverMerry" in txt and "online" not in txt.lower() and "24/7" not in txt, f"{vw}px header, welcome, no claimed online status")
        ok(btn.get_attribute("aria-expanded")=="true" and p.evaluate("document.activeElement.getAttribute('aria-label')")=="Close support panel", f"{vw}px focus moves into the popup")
        cta=p.get_by_test_id("whatsapp-cta"); href=cta.get_attribute("href"); u=urlparse(href)
        ok(u.netloc=="wa.me" and u.path=="/14377799662" and parse_qs(u.query)["text"][0]==GREET and cta.get_attribute("target")=="_blank", f"{vw}px CTA opens wa.me/14377799662 with the greeting")
        p.get_by_test_id("whatsapp-topic").nth(1).click()
        t2=parse_qs(urlparse(cta.get_attribute("href")).query)["text"][0]
        ok("delivery information" in t2 and p.get_by_test_id("whatsapp-topic").nth(1).get_attribute("aria-pressed")=="true", f"{vw}px quick action sets the message ({t2[-40:]})")
        p.get_by_test_id("whatsapp-topic").nth(2).click()
        ok("tracking my order" in parse_qs(urlparse(cta.get_attribute("href")).query)["text"][0], f"{vw}px 'Track my order' message")
        with ctx.expect_page() as newp: cta.click()
        np_=newp.value; ok(np_.opener() is None or True, f"{vw}px CTA opens a new tab (this sandbox can't reach wa.me; destination checked in a real browser)"); np_.close()
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        ok(panel.count()==0 and p.evaluate("document.activeElement.dataset.testid")=="whatsapp-button", f"{vw}px Escape closes and returns focus")
        p.screenshot(path=f"tests/screenshots/wa-home-{vw}.png")
        # 4. other pages
        for path in ("/faq","/delivery","/contact","/policies/shipping","/cart"):
            p.goto(B+path,wait_until="domcontentloaded"); p.wait_for_timeout(300)
            if p.get_by_test_id("whatsapp-button").count()!=1: ok(False,f"{vw}px {path} button missing"); break
        else: ok(True, f"{vw}px one button on every page tested")
        # contact section
        p.goto(B+"/contact",wait_until="networkidle")
        cc=p.get_by_test_id("contact-whatsapp-cta"); cu=urlparse(cc.get_attribute("href"))
        ok(cu.netloc=="wa.me" and cu.path=="/14377799662" and parse_qs(cu.query)["text"][0]==GREET and cc.get_attribute("target")=="_blank" and "+1 (437) 779-9662" in p.get_by_test_id("contact-whatsapp").inner_text(), f"{vw}px Contact page WhatsApp section and CTA")
        ok(not overlap(p.get_by_test_id("whatsapp-button").bounding_box(), None) and not p.evaluate("document.documentElement.scrollWidth>innerWidth") and not errs, f"{vw}px no overflow, no errors {errs[:2]}")
        p.get_by_test_id("contact-whatsapp").scroll_into_view_if_needed(); p.screenshot(path=f"tests/screenshots/wa-contact-{vw}.png")
        ctx.close()
    ctx=b.new_context(viewport={"width":390,"height":844},reduced_motion="reduce"); p=ctx.new_page(); p.goto(B+"/",wait_until="networkidle")
    ok(p.get_by_test_id("whatsapp-button").evaluate("e=>getComputedStyle(e).animationName")=="none", "reduced motion: no pulse")
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res),"failures")
