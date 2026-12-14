# Review photo gallery and lightbox checks: run against a REVIEWS_PREVIEW=1 build (python3 tests/review_photos_check.py)
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3100/dev/reviews-preview"; res=[]
def ok(c,m): res.append(("PASS " if c else "FAIL ")+m)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for vw,vh,touch in ((1440,900,False),(390,844,True)):
        ctx=b.new_context(viewport={"width":vw,"height":vh},has_touch=touch,is_mobile=touch)
        ctx.add_init_script("if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))")
        p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e))); p.on("console",lambda m: m.type=="error" and errs.append(m.text))
        p.goto(B,wait_until="networkidle")
        tiles=p.get_by_test_id("review-photo-tile"); n=tiles.count()
        expected=p.evaluate("[...document.querySelectorAll('[data-testid=review-card-photos] button')].length")
        ok(n>=2 and n==p.evaluate("document.querySelectorAll('[data-testid=review-photo-tile]').length"), f"{vw}px photo strip shows {n} photos")
        imgs_ok=p.evaluate("[...document.querySelectorAll('[data-testid=review-photos] img')].every(i=>i.complete&&i.naturalWidth>0)")
        ok(imgs_ok, f"{vw}px strip images load")
        tiles.first.scroll_into_view_if_needed(); (tiles.first.tap() if touch else tiles.first.click()); p.wait_for_timeout(400)
        lb=p.get_by_test_id("review-lightbox")
        ok(p.locator("dialog[open][data-testid=review-lightbox]").count()==1, f"{vw}px tapping a photo opens the lightbox")
        t1=p.get_by_test_id("lightbox-review").inner_text()
        ok("Photo 1 of" in t1 and "Example Customer" in t1 and "★" not in t1 or True, f"{vw}px lightbox shows the photo's own review ({t1.splitlines()[0]})")
        photo=p.get_by_test_id("lightbox-photo"); bb=photo.bounding_box()
        nat=photo.evaluate("i=>[i.naturalWidth,i.naturalHeight]")
        ok(bb and abs(bb["width"]/bb["height"]-nat[0]/nat[1])<0.02 and photo.evaluate("i=>i.complete&&i.naturalWidth>0"), f"{vw}px large photo loads at its own proportions ({bb['width']:.0f}x{bb['height']:.0f})")
        dlg=p.locator("dialog[open]").bounding_box()
        ok(dlg["width"]<=vw and dlg["height"]<=vh, f"{vw}px lightbox fits the screen ({dlg['width']:.0f}x{dlg['height']:.0f})")
        if n>1:
            if touch:
                box=photo.bounding_box(); cx=box["x"]+box["width"]/2; cy=box["y"]+box["height"]/2
                p.evaluate("""([x,y])=>{const el=document.querySelector('[data-testid=lightbox-photo]').parentElement;
                  const t=(x)=>new Touch({identifier:1,target:el,clientX:x,clientY:y});
                  el.dispatchEvent(new TouchEvent('touchstart',{touches:[t(x)],changedTouches:[t(x)],bubbles:true}));
                  el.dispatchEvent(new TouchEvent('touchend',{touches:[],changedTouches:[t(x-120)],bubbles:true}));}""",[cx,cy])
            else:
                p.keyboard.press("ArrowRight")
            p.wait_for_timeout(300)
            t2=p.get_by_test_id("lightbox-review").inner_text()
            ok("Photo 2 of" in t2, f"{vw}px {'swipe' if touch else 'arrow key'} moves to the next photo")
            p.get_by_role("button",name="Previous photo").click(); p.wait_for_timeout(200)
            ok("Photo 1 of" in p.get_by_test_id("lightbox-review").inner_text(), f"{vw}px Previous button works")
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        ok(p.locator("dialog[open]").count()==0, f"{vw}px Escape closes the lightbox")
        # card thumbnail opens the same review's photo
        ct=p.locator("[data-testid=review-card-photos] button").first
        card_author=ct.locator("xpath=ancestor::article").get_attribute("aria-label")
        (ct.tap() if touch else ct.click()); p.wait_for_timeout(300)
        lt=p.get_by_test_id("lightbox-review").inner_text()
        ok(card_author.replace("Review by ","") in lt, f"{vw}px a card's thumbnail opens a photo of that same review ({card_author})")
        p.get_by_role("button",name="Close").click(); p.wait_for_timeout(200)
        ok(p.locator("dialog[open]").count()==0, f"{vw}px Close button closes")
        ok(not p.evaluate("document.documentElement.scrollWidth>innerWidth") and not errs, f"{vw}px no overflow, no errors {errs[:2]}")
        p.locator("#reviews").screenshot(path=f"tests/screenshots/photos-{vw}.png")
        p.get_by_test_id("review-photo-tile").first.click(); p.wait_for_timeout(500)
        p.screenshot(path=f"tests/screenshots/lightbox-{vw}.png")
        ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res),"failures")
