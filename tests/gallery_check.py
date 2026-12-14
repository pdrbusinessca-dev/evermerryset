# Gallery interaction checks (run against `next start -p 3100`): python3 tests/gallery_check.py
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3100/"
res=[]
def ok(c,m): res.append(("PASS" if c else "FAIL")+" "+m)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for vw,vh,touch in ((1440,900,False),(390,844,True)):
        ctx=b.new_context(viewport={"width":vw,"height":vh},has_touch=touch,is_mobile=touch)
        ctx.add_cookies([{"name":"em_consent","value":"essential","url":B}])
        p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e)))
        p.goto(B,wait_until="networkidle")
        cb=p.get_by_role("button",name="Reject non-essential")
        if cb.count(): cb.click()
        strip=p.locator("ul[aria-label='Choose an image or the video']"); strip.scroll_into_view_if_needed()
        counter=p.locator("[aria-roledescription=carousel] p[aria-live]")
        n=p.locator("[data-thumb]").count()
        # watch aria-current changes during a long jump (1 -> 7): no flashing through intermediates
        p.evaluate("""() => { window.__seen=[]; const ul=document.querySelector('ul[aria-label="Choose an image or the video"]');
          new MutationObserver(()=>{const i=[...ul.querySelectorAll('button')].findIndex(b=>b.getAttribute('aria-current')==='true'); if(window.__seen.at(-1)!==i) window.__seen.push(i);}).observe(ul,{subtree:true,attributes:true,attributeFilter:['aria-current']}); }""")
        for i in [6,0]+list(range(n)):
            t=p.locator("[data-thumb]").nth(i); t.scroll_into_view_if_needed(); t.click(); p.wait_for_timeout(900)
            st=p.evaluate("""(i)=>{const tr=document.querySelector('[aria-roledescription=carousel] > div');const btns=[...document.querySelectorAll('[data-thumb]')];
              const sel=document.querySelector('[data-testid=thumb-selection]');const sb=sel?.getBoundingClientRect(), bb=btns[i].getBoundingClientRect();
              const ul=btns[i].closest('ul').getBoundingClientRect();
              return {slide:Math.round(tr.scrollLeft/tr.clientWidth), aligned: Math.abs(tr.children[i].getBoundingClientRect().left - tr.getBoundingClientRect().left) < 1.5,
                cur:btns.map(b=>b.getAttribute('aria-current')==='true'), sel: sb && [sb.left-bb.left, sb.top-bb.top, sb.right-bb.right, sb.bottom-bb.bottom].map(v=>Math.round(v*10)/10),
                visible: bb.left>=ul.left-1 && bb.right<=ul.right+1, ring:getComputedStyle(btns[i]).boxShadow, bg:getComputedStyle(btns[i]).backgroundColor}}""",i)
            kind=p.locator("[data-thumb]").nth(i).get_attribute("data-thumb")
            good= st["slide"]==i and st["aligned"] and st["cur"].count(True)==1 and st["cur"][i] and st["sel"]==[-3,-3,3,3] and st["visible"]
            if kind=="image": good = good and counter.inner_text()==f"{i+1} / {n}"
            if i in (6,0) and len(res)<2: pass
            dbg=counter.inner_text() if kind=="image" else "-"
            ok(good,f"[{dbg}] {vw}px thumb {i+1} ({kind}): slide {st['slide']+1}, one active, outline {st['sel']}, in view {st['visible']}")
        seen=p.evaluate("window.__seen")
        ok(seen[:2]==[6,0], f"{vw}px long jumps go straight to the target (active sequence starts {seen[:4]})")
        # arrows (desktop) / swipe (mobile)
        p.locator("[data-thumb]").nth(2).click(); p.wait_for_timeout(800)
        if vw>=768:
            p.get_by_role("button",name="Next image").click(); p.wait_for_timeout(800); a=counter.inner_text()
            p.get_by_role("button",name="Previous image").click(); p.get_by_role("button",name="Previous image").click(); p.wait_for_timeout(900)
            ok(a=="4 / 7" and p.locator("[data-thumb]").nth(1).get_attribute("aria-current")=="true", f"{vw}px arrows move slide and selection together (next → {a}, back twice → video selected)")
        else:
            p.evaluate("(()=>{const t=document.querySelector('[aria-roledescription=carousel] > div'); t.scrollTo({left:t.clientWidth*4});})()"); p.wait_for_timeout(800)
            ok(counter.inner_text()=="5 / 7" and p.locator("[data-thumb]").nth(4).get_attribute("aria-current")=="true", f"{vw}px swipe updates counter and selected thumbnail (5 / 7)")
        # keyboard on the strip
        p.locator("[data-thumb]").nth(3).click(); p.wait_for_timeout(700); p.keyboard.press("ArrowRight"); p.wait_for_timeout(800)
        f=p.evaluate("document.activeElement.getAttribute('aria-label')")
        ok(counter.inner_text()=="5 / 7" and f=="Show image 5 of 7", f"{vw}px arrow keys on the thumbnails move selection and focus ({f})")
        # fullscreen viewer
        p.get_by_role("button",name="View full screen").click(); p.wait_for_timeout(300)
        p.keyboard.press("ArrowRight"); p.wait_for_timeout(500); c1=counter.inner_text()
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        ok(c1=="6 / 7" and p.locator("dialog[open]").count()==0 and p.locator("[data-thumb]").nth(5).get_attribute("aria-current")=="true", f"{vw}px full screen arrows sync back to the gallery ({c1})")
        # video
        p.locator("[data-thumb=video]").click(); p.wait_for_timeout(800)
        p.get_by_test_id("video-play-large").click(); p.wait_for_timeout(1800)
        v=p.locator("[data-testid=gallery-video] video").evaluate("v=>({paused:v.paused,t:v.currentTime})")
        ok(not v["paused"] and v["t"]>0.4 and p.locator("[data-thumb=video]").get_attribute("aria-current")=="true", f"{vw}px video thumbnail selects and plays the video ({v['t']:.1f}s)")
        p.locator("[data-thumb]").nth(0).click(); p.wait_for_timeout(700)
        ok(p.locator("[data-testid=gallery-video] video").evaluate("v=>v.paused"), f"{vw}px leaving the video pauses it")
        ov=p.evaluate("document.documentElement.scrollWidth>innerWidth")
        ok(not ov and not errs, f"{vw}px no page overflow, no errors {errs[:1]}")
        # screenshots
        p.locator("[data-thumb]").nth(2).click(); p.wait_for_timeout(900)
        car=p.locator("[aria-roledescription=carousel]").bounding_box(); sb=strip.bounding_box()
        p.mouse.move(0,0)
        p.screenshot(path=f"tests/screenshots/gallery-{vw}.png",clip={"x":0 if vw<600 else car["x"]-20,"y":car["y"]-10,"width":vw if vw<600 else car["width"]+40,"height":sb["y"]+sb["height"]-car["y"]+24})
        p.locator("[data-thumb]").nth(1).click(); p.wait_for_timeout(900)
        p.screenshot(path=f"tests/screenshots/strip-video-{vw}.png",clip={"x":0 if vw<600 else sb["x"]-12,"y":sb["y"]-12,"width":vw if vw<600 else sb["width"]+24,"height":sb["height"]+24})
        ctx.close()
    # reduced motion
    ctx=b.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce"); p=ctx.new_page(); p.goto(B,wait_until="networkidle")
    p.locator("[data-thumb]").nth(4).click(); p.wait_for_timeout(150)
    ok(p.locator("[aria-roledescription=carousel] p[aria-live]").inner_text()=="5 / 7", "reduced motion: selection is instant")
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res),"failures")
