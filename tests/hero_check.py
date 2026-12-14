from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3100/"; res=[]
def ok(c,m): res.append(("PASS " if c else "FAIL ")+m)
DESK=("evermerry-hero-desktop-v5",1672/941); MOB=("evermerry-hero-mobile-v6",1086/1448)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for vw,vh in ((1440,900),(1024,768),(768,1024),(430,932),(390,844),(375,812)):
        ctx=b.new_context(viewport={"width":vw,"height":vh},device_scale_factor=2,has_touch=vw<768,is_mobile=vw<768)
        ctx.add_cookies([{"name":"em_consent","value":"essential","url":B}])
        imgs=[]; ctx.on("request",lambda r: "hero" in r.url and imgs.append(r.url))
        p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e)))
        p.goto(B,wait_until="networkidle"); p.wait_for_timeout(400)
        want,ratio=(DESK if vw>=768 else MOB); other=MOB[0] if vw>=768 else DESK[0]
        img=p.locator(".hero-art img")
        info=img.evaluate("i=>({cur:i.currentSrc,w:i.getBoundingClientRect().width,h:i.getBoundingClientRect().height,nw:i.naturalWidth,nh:i.naturalHeight,fp:i.fetchPriority,ld:i.loading})")
        art=p.locator(".hero-art").bounding_box()
        ok(want in info["cur"] and not any(other in u for u in imgs), f"{vw}px loads only the {'desktop' if vw>=768 else 'mobile'} banner ({info['cur'].split('url=')[-1][:60]})")
        ok(abs(info["w"]/info["h"]-ratio)<0.01 and abs(art["width"]/art["height"]-ratio)<0.01 and abs(info["w"]-vw)<1, f"{vw}px banner keeps its proportions, full width ({info['w']:.0f}×{info['h']:.0f})")
        ok(info["fp"]=="high" and info["ld"]=="eager", f"{vw}px hero loads eagerly with high priority")
        # CTA overlay matches the drawn button
        hs=p.locator("[data-hotspot]"); ok(hs.count()==1, f"{vw}px one CTA overlay only")
        hb=hs.bounding_box(); ix,iy=art["x"],art["y"]; sc=info["w"]/(1672 if vw>=768 else 1086)
        exp=(502,723,1215,813) if vw>=768 else (248,1073,832,1205)
        drawn_h=(exp[3]-exp[1])*sc
        d=[abs(hb["x"]-ix-exp[0]*sc),abs(hb["x"]+hb["width"]-ix-exp[2]*sc),abs(hb["y"]+hb["height"]/2-iy-(exp[1]+exp[3])/2*sc)]
        ok(max(d)<1.5 and hb["height"]>=44 and hb["height"]-drawn_h<=9.5, f"{vw}px CTA overlay sits on the drawn button (max error {max(d):.1f}px; drawn {drawn_h:.0f}px, target {hb['height']:.0f}px)")
        ok(hs.get_attribute("aria-label")=="Order your Christmas tree today", f"{vw}px CTA has an accessible name")
        # no duplicate logo at top; header logo returns after scrolling
        lg=p.locator(".site-header .hdr-logo")
        top_hidden=lg.evaluate("e=>getComputedStyle(e).visibility")=="hidden"
        # header must not overlap the artwork logo
        hdr=p.locator(".hdr-surface").bounding_box(); logo_top=art["y"]+art["height"]*(0.045 if vw>=768 else 0.022)
        ok(top_hidden and hdr["y"]+hdr["height"]<=logo_top+0.5, f"{vw}px header logo hidden while the artwork logo shows; header clear of it (header bottom {hdr['y']+hdr['height']:.0f} ≤ logo top {logo_top:.0f})")
        p.screenshot(path=f"/tmp/gal/hero-{vw}.png")
        p.mouse.wheel(0, art["height"]*0.6); p.wait_for_timeout(700)
        ok(lg.evaluate("e=>getComputedStyle(e).visibility")=="visible", f"{vw}px header logo returns after scrolling past the banner logo")
        p.mouse.wheel(0, -5000); p.wait_for_timeout(600)
        # bottom transition: last rows of the banner match the page cream
        col=p.evaluate("""()=>{const a=document.querySelector('.hero-art').getBoundingClientRect();return getComputedStyle(document.querySelector('.hero-art-section')).backgroundColor}""")
        ok(col=="rgb(250, 249, 245)", f"{vw}px hero sits on the page cream ({col})")
        # overflow
        ok(not p.evaluate("document.documentElement.scrollWidth>innerWidth") and not errs, f"{vw}px no horizontal overflow, no errors")
        # CTA works (tap on mobile)
        if vw<768: hs.tap()
        else: hs.click()
        p.wait_for_timeout(1000)
        ok(p.url.endswith("#offer") and abs(p.locator("#offer").bounding_box()["y"])<250, f"{vw}px CTA goes to the tree (#offer)")
        # header functions: cart opens; mobile menu opens
        p.locator("header").get_by_role("button", name="Cart", exact=False).first.click(); p.wait_for_timeout(500)
        opened=p.locator("[role=dialog], dialog[open], [data-testid=cart-drawer]").count()>0
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        if vw<768:
            p.locator("header").get_by_role("button",name="Menu").click(); p.wait_for_timeout(300)
            opened = opened and p.locator("#mobile-menu").is_visible()
        ok(opened, f"{vw}px header cart{' and menu' if vw<768 else ''} work")
        ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res),"failures")
