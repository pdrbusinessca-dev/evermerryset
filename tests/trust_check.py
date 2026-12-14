# Trust row checks; the old announcement bar's wording stays gone (new bar: tests/announcement_check.py) (run against `next start -p 3100`): python3 tests/trust_check.py
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3100/"; res=[]
def ok(c,m): res.append(("PASS " if c else "FAIL ")+m)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for vw,vh in ((1440,900),(1024,768),(768,1024),(430,932),(390,844),(375,812)):
        ctx=b.new_context(viewport={"width":vw,"height":vh},device_scale_factor=2)
        ctx.add_init_script("if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))")
        p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e)))
        p.goto(B,wait_until="networkidle"); p.wait_for_timeout(400)
        body=p.locator("body").inner_text()
        hdr=p.locator("header").first.bounding_box()
        ann=p.get_by_test_id("announcement-bar"); ab=ann.bounding_box()
        ok("Christmas is here" not in body and "Trees from" not in body and ann.count()==1 and abs(hdr["y"]-(ab["y"]+ab["height"]))<=0.5, f"{vw}px old bar wording gone; one new announcement bar, header directly under it (y={hdr['y']:.0f})")
        first=p.evaluate("(()=>{const b=document.body.children; return [...b].filter(e=>getComputedStyle(e).display!=='none' && e.getBoundingClientRect().height>0).map(e=>e.tagName+(e.id?'#'+e.id:'')).slice(0,3)})()")
        items=p.get_by_test_id("trust-item"); boxes=[items.nth(i).bounding_box() for i in range(items.count())]
        icons=[items.nth(i).locator("svg").bounding_box() for i in range(items.count())]
        rows=len({round(bx["y"]) for bx in boxes})
        exp_rows=1 if vw>=1024 else 2
        ok(items.count()==4 and rows==exp_rows, f"{vw}px four items in {rows} row(s) (expected {exp_rows})")
        ok(all(abs(ic["width"]-28)<0.5 and abs(ic["height"]-28)<0.5 for ic in icons) and all(abs((ic["x"]+ic["width"]/2)-(bx["x"]+bx["width"]/2))<1 for ic,bx in zip(icons,boxes)), f"{vw}px icons 28px and centred over their text")
        ws=[round(bx["width"]) for bx in boxes]; ok(max(ws)-min(ws)<=1, f"{vw}px equal column widths {ws}")
        tops=[round(ic["y"]) for ic in icons]; ok(len(set(tops[:2]))==1 and (vw<1024 or len(set(tops))==1), f"{vw}px icons aligned per row")
        hero=p.locator("section[aria-labelledby=hero-title]").bounding_box(); tb=p.get_by_test_id("trust-bar").bounding_box()
        ok(abs(tb["y"]-(hero["y"]+hero["height"]))<1, f"{vw}px trust row directly under the hero")
        bgs=p.evaluate("[getComputedStyle(document.querySelector('[data-testid=trust-bar]')).backgroundColor, getComputedStyle(document.querySelector('.hero-art-section')).backgroundColor]")
        ok(bgs[0]==bgs[1]=="rgb(250, 249, 245)", f"{vw}px same cream as the hero {bgs}")
        t=p.get_by_test_id("trust-bar").inner_text()
        ok("Fast & Secure Delivery" in t and "Secure Payments" in t and "powered by Shopify" in t and "Shop Pay" not in t and "Support You Can Reach" in t and "Clear CAD Prices" in t and "Years of Experience" not in t and "Happy Customers" not in t, f"{vw}px copy as approved (14 Dec 2026: no unverified claims); no Shop Pay claim while unconfirmed")
        ok(not p.evaluate("document.documentElement.scrollWidth>innerWidth") and not errs, f"{vw}px no overflow, no errors")
        p.screenshot(path=f"tests/screenshots/top-{vw}.png")
        p.get_by_test_id("trust-bar").scroll_into_view_if_needed(); p.wait_for_timeout(200)
        p.get_by_test_id("trust-bar").screenshot(path=f"tests/screenshots/trust-{vw}.png")
        ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res),"failures")
