"""
EverMerry browser test suite (Playwright for Python, Chromium).

Usage:
  npm run build && npx next start -p 3100 &
  python3 tests/e2e.py [base_url]

Writes screenshots to tests/screenshots/. Exits non-zero on any failure.
"""
import pathlib
import json
import re
import sys

from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3100"
ROOT = pathlib.Path(__file__).parent
SHOTS = ROOT / "screenshots"
SHOTS.mkdir(exist_ok=True)
AXE = (ROOT.parent / "node_modules/axe-core/axe.min.js").read_text()

WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1440]
PAGES = ["/", "/cart",
         "/delivery", "/faq", "/contact", "/policies/shipping", "/policies/returns",
         "/policies/cancellation", "/policies/purchase-terms", "/policies/terms",
         "/policies/privacy", "/policies/cookies"]

failures: list[str] = []


def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)


EXT_MAP_HOST = "google.com"  # the embedded map; this sandbox cannot reach it
STILL_CSS = ".float-item{animation:none!important}.acc-bubble{transition:none!important}"


def new_page(browser, width, consent=True, still=True):
    ctx = browser.new_context(viewport={"width": width, "height": 900})
    if still:  # functional checks need still targets; the float itself is tested in section 6i
        ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent="
                            + repr(STILL_CSS).replace("'", '"') + ";document.head.append(s)})")
    if consent:  # pre-decide cookies so the banner does not cover screenshots
        ctx.add_init_script(
            "if (window === window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))")
    page = ctx.new_page()
    errors = []
    # The embedded Google map is on a host this test sandbox cannot reach; its load errors are not page errors.
    page.on("console", lambda m: m.type == "error" and EXT_MAP_HOST not in ((m.location or {}).get("url") or "") and errors.append(m.text))
    page.on("pageerror", lambda e: errors.append(str(e)))
    return page, errors


def layout_ok(page):
    return page.evaluate("""() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      // WCAG 2.5.8 exempts links inline in a sentence.
      const isInline = el => el.tagName === 'A' && el.parentElement &&
        el.parentElement.textContent.trim().length > el.textContent.trim().length + 5;
      const small = [...document.querySelectorAll('a, button, input, summary, select')]
        .filter(el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('.sr-only')
            && !isInline(el) && (r.height < 44 && r.width < 44 || r.height < 24); })
        .map(el => (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40));
      return { overflow, small };
    }""")


with sync_playwright() as p:
    browser = p.chromium.launch()

    # 1. Responsive layout, touch targets, console errors on every page x width.
    for w in WIDTHS:
        for path in PAGES:
            page, errors = new_page(browser, w)
            page.goto(BASE + path, wait_until="networkidle")
            page.wait_for_timeout(300)
            r = layout_ok(page)
            check(not r["overflow"], f"{w}px {path}: no horizontal overflow")
            check(not r["small"], f"{w}px {path}: touch targets >= 44px {r['small'][:3]}")
            check(not errors, f"{w}px {path}: no console errors {errors[:2]}")
            if path in ("/", "/cart"):
                name = path.strip("/").replace("/", "_") or "home"
                page.screenshot(path=str(SHOTS / f"{name}_{w}.png"), full_page=True)
            page.context.close()

    # 2. Accessibility (axe-core, WCAG 2 A/AA) at 390px.
    for path in PAGES:
        page, _ = new_page(browser, 390)
        page.goto(BASE + path, wait_until="networkidle")
        page.add_script_tag(content=AXE)
        v = page.evaluate("async () => (await axe.run(document, {runOnly: ['wcag2a','wcag2aa']})).violations"
                          ".map(v => v.id + ' (' + v.nodes.length + ')')")
        check(not v, f"a11y {path}: {v}")
        page.context.close()

    # 3. Cookie consent: banner, reject, customize, persistent preferences.
    page, _ = new_page(browser, 390, consent=False)
    page.goto(BASE + "/", wait_until="networkidle")
    banner = page.get_by_role("region", name="Cookie choices")
    check(banner.is_visible(), "consent banner shown on first visit")
    page.get_by_role("button", name="Reject non-essential").first.click()
    check(not banner.is_visible(), "banner closes after reject")
    stored = page.evaluate("JSON.parse(localStorage.getItem('em_consent_v1'))")
    check(stored["advertising"] is False, "reject stores advertising=false")
    page.get_by_role("button", name="Cookie preferences").click()
    dialog = page.get_by_role("dialog", name="Cookie preferences")
    check(dialog.is_visible(), "footer reopens cookie preferences")
    dialog.get_by_label(re.compile("Advertising")).check()
    dialog.get_by_role("button", name="Save choices").click()
    stored = page.evaluate("JSON.parse(localStorage.getItem('em_consent_v1'))")
    check(stored["advertising"] is True, "customize saves advertising=true")
    page.wait_for_timeout(300)
    check(page.evaluate("typeof window.fbq") == "function" and page.evaluate("window.__emMetaPixelInit") == "2312667409577361",
          "Pixel 2312667409577361 initialised once advertising consent is given")
    page.context.close()

    # 4. Mobile navigation.
    page, _ = new_page(browser, 375)
    page.goto(BASE + "/faq", wait_until="networkidle")
    page.get_by_role("button", name="Menu").click()
    menu = page.get_by_role("navigation", name="Mobile")
    check(menu.is_visible(), "mobile menu opens")
    menu.get_by_role("link", name="Contact").click()
    page.wait_for_url("**/contact")
    check(not page.get_by_role("navigation", name="Mobile").is_visible(), "mobile menu closes after navigating")

    # 5. FAQ interaction.
    page.goto(BASE + "/faq", wait_until="networkidle")
    first = page.locator("details").first
    first.locator("summary").click()
    check(first.get_attribute("open") is not None, "FAQ item expands")
    page.context.close()

    # 6. Sales page: hero, story, every image slot labelled, offer configuration.
    page, errors = new_page(browser, 390)
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(1800)
    check(" ".join(page.get_by_role("heading", level=1).inner_text().split()).replace("\xa0", " ").startswith("Bring the Magic of Christmas Home"), "hero headline (screen-reader text) renders")
    hero_cta = page.get_by_role("link", name="Order your Christmas tree today")
    check(hero_cta.bounding_box()["y"] + 48 <= 844, "mobile: primary CTA visible in first screen")
    layout = page.evaluate("""() => {
      const main = document.querySelector('main');
      const hero = main.querySelector('section[aria-labelledby=hero-title]');
      const allowed = ['rgb(250, 249, 245)', 'rgb(247, 247, 242)', 'rgb(255, 255, 255)'];
      const secs = [...main.querySelectorAll(':scope > section')].filter(s => s !== hero);
      return { next: hero.nextElementSibling && hero.nextElementSibling.getAttribute('data-testid'),
               after: hero.nextElementSibling && hero.nextElementSibling.nextElementSibling && hero.nextElementSibling.nextElementSibling.id,
               badBg: secs.filter(s => !allowed.includes(getComputedStyle(s).backgroundColor)).map(s => s.id || s.getAttribute('aria-labelledby')),
               // No image backgrounds anywhere (gradients are allowed: the hero dissolve and the glass sheen).
               bgImages: [...document.querySelectorAll('body *')].filter(e => { const b = getComputedStyle(e).backgroundImage;
                 return b !== 'none' && b.includes('url('); }).length };
    }""")
    check(layout["next"] == "trust-bar" and layout["after"] == "offer", "the trust row sits directly under the hero, then the product section")
    check(not layout["badBg"], f"all sections below the hero use the solid palette {layout['badBg']}")
    check(layout["bgImages"] == 0, "no CSS background images anywhere")
    alts = page.evaluate("[...document.querySelectorAll('main img')].filter(i => !i.closest('[aria-hidden=true]')).map(i => i.alt)")
    check(all(a is not None for a in alts), "every image has an alt attribute")
    hero_img = page.locator("section[aria-labelledby=hero-title] img[alt]:not([alt=\"\"])")
    check(hero_img.get_attribute("fetchpriority") == "high" or hero_img.get_attribute("loading") != "lazy", "hero photo loads eagerly")
    # The artwork's one button, "Order Your Christmas Tree Today", leads to the tree.
    check(page.locator(".hero-hit").count() == 1, "the hero has exactly one click target (the drawn CTA)")
    page.get_by_role("link", name="Order your Christmas tree today").click()
    page.wait_for_timeout(900)
    check(page.url.endswith("#offer"), "hero CTA leads to the Christmas tree (#offer)")
    offer_top = page.locator("#offer").bounding_box()["y"]
    check(-5 <= offer_top < 300, f"tree section scrolled into view ({offer_top:.0f}px)")
    check(page.locator("#offer").get_by_role("radio").count() == 2, "only the size choice remains (no configuration radios)")
    check(page.get_by_text("Complete Christmas Bundle").count() == 0, "no Complete Christmas Bundle product anywhere on the page")
    expect(page.locator("#offer-price")).to_contain_text("$67.90")

    # 6a. Hero → product transition: no tear remnants; the banner scrolls normally; the product
    # columns rise in with the scroll (CSS scroll-driven), reverse on the way up, never shift layout.
    for vw, vh in [(390, 844), (768, 1024), (1440, 900)]:
        tp, terr = new_page(browser, vw)
        tp.set_viewport_size({"width": vw, "height": vh})
        tp.goto(BASE + "/", wait_until="networkidle")
        tp.wait_for_timeout(300)
        gone = tp.evaluate("""() => ({ reveal: document.querySelectorAll('[data-reveal], [data-torn-strip], [data-santa], .hero-frame').length,
            canvases: document.querySelectorAll('.hero-art-section canvas').length, art: document.querySelectorAll('.hero-art').length,
            santa: [...document.images].filter(i => /santa/i.test(i.src)).length })""")
        check(gone == {"reveal": 0, "canvases": 0, "art": 1, "santa": 0}, f"{vw}px tearing animation fully removed {gone}")
        cols = tp.locator("#offer .rise-in")
        check(cols.count() == 2, f"{vw}px gallery and purchase column use the rise-in transition")
        st = lambda: tp.evaluate("""() => { const h = document.querySelector('.hero-art').getBoundingClientRect();
            const c = [...document.querySelectorAll('#offer .rise-in')].map(e => { const cs = getComputedStyle(e); return [+cs.opacity, cs.transform]; });
            return { heroTop: h.top, heroH: h.height, cols: c, offerTop: document.querySelector('#offer').offsetTop, tl: getComputedStyle(document.querySelector('#offer .rise-in')).animationTimeline }; }""")
        s0 = st()
        tp.evaluate("window.scrollTo(0, 120)"); tp.wait_for_timeout(250)
        s1 = st()
        check(abs((s0["heroTop"] - s1["heroTop"]) - 120) < 2 and s1["heroH"] == s0["heroH"], f"{vw}px banner stays stable: it scrolls with the page, no pinning or tearing")
        check("view" in (s1["tl"] or ""), f"{vw}px transition is scroll-driven ({s1['tl']})")
        # Find a point where the purchase column is mid-transition, then go further and come back.
        tp.evaluate("document.querySelector('#offer .rise-in-late').scrollIntoView({block: 'end', behavior: 'instant'}); window.scrollBy({top: -window.innerHeight * 0.85, behavior: 'instant'})")
        tp.wait_for_timeout(250)
        mid = st()
        tp.evaluate("document.querySelector('#offer-title').scrollIntoView({block: 'start', behavior: 'instant'})"); tp.wait_for_timeout(250)
        done = st()
        ty_ = lambda t_: 0.0 if t_ == "none" else abs(float(t_.rstrip(")").split(",")[5]))
        check(all(o >= 0.98 and ty_(t_) <= 1 for o, t_ in done["cols"]), f"{vw}px product fully visible once in view {done['cols']}")
        check(done["offerTop"] == s0["offerTop"], f"{vw}px no layout shift ({s0['offerTop']} → {done['offerTop']})")
        tp.evaluate("window.scrollTo({top: 0, behavior: 'instant'})"); tp.wait_for_timeout(250)
        back = st()
        check(back == s0, f"{vw}px scrolling back up restores the starting state exactly")
        opac = tp.evaluate("""async () => { const seen = []; const top = document.querySelector('#offer').offsetTop;
            for (let y = Math.max(0, top - innerHeight); y <= top + innerHeight; y += 40) {
              window.scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
              seen.push(...[...document.querySelectorAll('#offer .rise-in')].map(e => +getComputedStyle(e).opacity)); }
            window.scrollTo({ top: 0, behavior: 'instant' }); return [...new Set(seen.filter(o => o > 0 && o < 1).map(o => o.toFixed(2)))].map(Number).slice(0, 4); }""")
        check(any(0 < o < 1 for o in opac) or vw >= 1440, f"{vw}px mid-scroll: a column is part-way through its fade {opac}")
        check(not terr and not layout_ok(tp)["overflow"], f"{vw}px transition: no overflow, no console errors")
        tp.context.close()
    # Reduced motion: no transition; everything simply visible.
    rctx = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    rctx.add_init_script("if (window === window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))")
    rm = rctx.new_page()
    rm.goto(BASE + "/", wait_until="networkidle")
    rs = rm.evaluate("[...document.querySelectorAll('#offer .rise-in')].map(e => [getComputedStyle(e).animationName, +getComputedStyle(e).opacity])")
    check(all(a == "none" and o == 1 for a, o in rs) and rm.locator(".hero-hit").count() == 1, f"reduced motion: no transition, content fully visible {rs}")
    rm.locator("#offer label", has_text="Large 7 ft").first.click()
    expect(rm.locator("#offer-price")).to_contain_text("$83.90")
    check(True, "reduced motion: shopping works")
    rctx.close()

    # 6b. Product gallery at the required widths.
    for gw in [360, 375, 390, 430, 768, 1440]:
        gp, gerr = new_page(browser, gw)
        gp.goto(BASE + "/#offer", wait_until="networkidle")
        gp.wait_for_timeout(600)
        info = gp.evaluate("""() => {
          const t = document.querySelector('[aria-roledescription=carousel] > div');
          const imgs = [...t.querySelectorAll('img')];
          const r = imgs[0].getBoundingClientRect();
          return { n: imgs.length, w: r.width, h: r.height, fit: getComputedStyle(imgs[0]).objectFit,
                   loading: imgs.map(i => i.loading), vw: innerWidth,
                   thumbs: [...document.querySelectorAll('[aria-label="Choose an image or the video"] button')].map(b => b.getBoundingClientRect().width) };
        }""")
        check(info["n"] == 6, f"{gw}px gallery has 6 images")
        check(abs(info["w"] - info["h"]) < 1 and info["fit"] == "contain", f"{gw}px gallery frame is square and uncropped (contain)")
        check(info["w"] <= info["vw"], f"{gw}px gallery fits the viewport")
        check(info["loading"][0] == "eager" and all(l == "lazy" for l in info["loading"][1:]), f"{gw}px first image eager, rest lazy")
        check(min(info["thumbs"]) >= 44, f"{gw}px thumbnails are >= 44px ({min(info['thumbs']):.0f})")
        counter = gp.locator("[aria-roledescription=carousel] p[aria-live]")
        gp.evaluate("(() => { const t = document.querySelector('[aria-roledescription=carousel] > div'); t.scrollTo({ left: t.clientWidth * 2 }); })()")
        gp.wait_for_timeout(500)
        check(counter.inner_text() == "3 / 7", f"{gw}px swipe moves to slide 3 (6 photos + video)")
        gp.get_by_role("button", name="Show image 5 of 7").click()
        gp.wait_for_timeout(700)
        check(counter.inner_text() == "5 / 7", f"{gw}px thumbnail selects slide 5")
        if gw >= 768:
            gp.get_by_role("button", name="Next image").click()
            gp.wait_for_timeout(700)
            check(counter.inner_text() == "6 / 7", f"{gw}px next arrow works")
        gp.get_by_role("button", name="View full screen").click()
        check(gp.locator("dialog[open]").count() == 1, f"{gw}px full screen opens")
        gp.keyboard.press("ArrowLeft")
        gp.wait_for_timeout(400)
        gp.keyboard.press("Escape")
        check(gp.locator("dialog[open]").count() == 0, f"{gw}px full screen closes with Escape")
        check(not layout_ok(gp)["overflow"] and not gerr, f"{gw}px gallery: no overflow, no console errors")
        if gw in (390, 1440):
            gp.screenshot(path=str(SHOTS / f"gallery_{gw}.png"))
        # Product video: a gallery slide, loaded only on play, with glass controls.
        if gw in (390, 768, 1440):
            mp4 = []
            gp.on("request", lambda r: r.url.endswith(".mp4") and mp4.append(r.url.rsplit("/", 1)[-1]))
            kinds = gp.locator("[data-thumb]").evaluate_all("els => els.map(e => e.dataset.thumb)")
            check(kinds == ["image", "video", "image", "image", "image", "image", "image"], f"{gw}px video thumbnail sits second, photos unchanged")
            check(gp.locator("[data-thumb=video] svg").count() == 1, f"{gw}px video thumbnail has a play icon")
            gp.locator("[data-thumb=video]").click(); gp.wait_for_timeout(800)
            vid = gp.locator("[data-testid=gallery-video] video")
            check(not mp4 and vid.get_attribute("preload") == "none" and vid.get_attribute("autoplay") is None and bool(vid.get_attribute("poster")),
                  f"{gw}px video: poster only, nothing downloaded before play, no autoplay")
            check(gp.get_by_role("button", name="View full screen").count() == 0, f"{gw}px photo viewer button hidden on the video slide")
            gp.get_by_test_id("video-play-large").click(); gp.wait_for_timeout(2000)
            st = vid.evaluate("v => ({ paused: v.paused, t: v.currentTime, src: v.currentSrc.split('/').pop() })")
            want = "evermerry-tree-1080.mp4" if gw >= 1024 else "evermerry-tree-720.mp4"
            check(not st["paused"] and st["t"] > 0.5 and st["src"] == want and mp4 == [want], f"{gw}px video plays ({st['src']}, {st['t']:.1f}s)")
            gp.get_by_test_id("video-toggle").click(); gp.wait_for_timeout(250)
            check(vid.evaluate("v => v.paused"), f"{gw}px pause works")
            gp.get_by_test_id("video-mute").click()
            check(vid.evaluate("v => v.muted"), f"{gw}px mute works")
            gp.get_by_test_id("video-mute").click()
            if gw >= 640:
                gp.get_by_test_id("video-volume").fill("0.4")
                check(abs(vid.evaluate("v => v.volume") - 0.4) < 0.01, f"{gw}px volume slider works")
            gp.get_by_test_id("video-fullscreen").click(); gp.wait_for_timeout(400)
            check(gp.evaluate("document.fullscreenElement?.dataset.testid") == "gallery-video", f"{gw}px fullscreen works")
            gp.evaluate("document.exitFullscreen()"); gp.wait_for_timeout(400)
            gp.get_by_test_id("video-toggle").click(); gp.wait_for_timeout(400)
            gp.get_by_test_id("video-back").click(); gp.wait_for_timeout(800)
            check(vid.evaluate("v => v.paused") and counter.inner_text() == "1 / 7", f"{gw}px 'Photos' returns to the first photo and pauses the video")
            gp.get_by_role("button", name="View full screen").click(); gp.keyboard.press("ArrowRight"); gp.wait_for_timeout(500)
            check(counter.inner_text() == "3 / 7", f"{gw}px photo viewer skips the video slide")
            gp.keyboard.press("Escape")
            check(not gerr and not layout_ok(gp)["overflow"], f"{gw}px video: no overflow, no console errors")
        gp.context.close()

    # 6c. Hero banner artwork (art direction, alignment of click targets) and header logo.
    # Approved v3 banners (10 Dec 2026); CTA boxes measured from the artwork's pixels.
    EXP = {"desktop": {"shop": (496, 592, 1224, 669), "W": 1671, "ratio": 1671 / 941, "off": 0},
           "mobile": {"shop": (47, 1224, 895, 1321), "W": 941, "ratio": 941 / 1672, "off": 0}}
    for hw, hh, dpr in [(320, 568, 2), (360, 780, 3), (390, 844, 3), (430, 932, 3), (768, 1024, 2), (1024, 768, 2), (1440, 900, 2)]:
        ctx = browser.new_context(viewport={"width": hw, "height": hh}, device_scale_factor=dpr)
        ctx.add_init_script("if (window === window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))")
        hp = ctx.new_page()
        herr = []
        hp.on("console", lambda m: m.type == "error" and herr.append(m.text))
        hp.goto(BASE + "/", wait_until="networkidle")
        hp.wait_for_timeout(400)
        r = hp.evaluate("""() => {
          const art = document.querySelector('.hero-art').getBoundingClientRect();
          const img = document.querySelector('.hero-art img'); const ib = img.getBoundingClientRect();
          const name = s => (decodeURIComponent(s).match(/evermerry-hero-(desktop|mobile)/) || [])[1];
          const loaded = [...new Set(performance.getEntriesByType('resource').map(e => name(e.name)).filter(Boolean))];
          const hs = [...document.querySelectorAll('.hero-hit')].map(a => { const q = a.getBoundingClientRect(); return { k: a.dataset.hotspot, v: [q.left, q.top, q.width, q.height] }; });
          const logo = document.querySelector('header a[href="/"] img'); const lr = logo.getBoundingClientRect();
          const logoHidden = getComputedStyle(document.querySelector('header .hdr-logo')).visibility === 'hidden';
          const hdr = document.querySelector('header .hdr-surface').getBoundingClientRect(); // the bar, or the floating pill
          return { kind: name(img.currentSrc), loaded, art: [art.left, art.top, art.width], ratio: ib.width / ib.height, srcW: +new URL(img.currentSrc).searchParams.get('w'), hs,
                   logoAlt: logo.alt, logoW: lr.width, logoH: lr.height, logoSrcW: +new URL(logo.currentSrc).searchParams.get('w'),
                   logoInside: lr.top >= hdr.top - 0.5 && lr.bottom <= hdr.bottom + 0.5, logoHidden, hdrBottom: hdr.bottom,
                   headerText: document.querySelector('header a[href="/"]').innerText.trim(), headers: document.querySelectorAll('header').length };
        }""")
        kind = "desktop" if hw >= 768 else "mobile"
        e = EXP[kind]
        check(r["kind"] == kind and r["loaded"] == [kind], f"{hw}px@{dpr}x hero shows the {kind} banner and downloads only it ({r['loaded']})")
        check(abs(r["ratio"] - e["ratio"]) < 0.005, f"{hw}px banner keeps its exact proportions")
        check(r["srcW"] >= min(e["W"], r["art"][2] * dpr) * 0.98, f"{hw}px@{dpr}x banner file is sharp enough ({r['srcW']}w)")
        s_ = r["art"][2] / e["W"]
        dev = 0
        tall = True
        for h_ in r["hs"]:
            x0, y0, x1, y1 = e[h_["k"]]
            # Same left/width as the drawn button, centred on it, at least 44px tall.
            dev = max(dev, abs(h_["v"][0] - (r["art"][0] + x0 * s_)), abs(h_["v"][2] - (x1 - x0) * s_),
                      abs(h_["v"][1] + h_["v"][3] / 2 - (r["art"][1] + (y0 + y1) / 2 * s_)))
            tall = tall and h_["v"][3] >= 43.5 and h_["v"][3] <= max(44.5, (y1 - y0) * s_ + 0.5)
        check(len(r["hs"]) == 1 and dev <= 1 and tall, f"{hw}px the click target sits on the drawn CTA, >= 44px tall (max {dev:.2f}px off)")
        check(r["logoHidden"] and r["hdrBottom"] <= r["art"][1] + r["art"][2] / e["ratio"] * (0.045 if kind == "desktop" else 0.022) + 0.5,
              f"{hw}px header logo hidden while the artwork logo shows, and the header never covers it")
        check(r["headers"] == 1, f"{hw}px only one site header")
        check(r["logoAlt"] == "EverMerry Canada" and r["headerText"] == "", f"{hw}px header shows the logo image, no duplicate text name")
        check(r["logoSrcW"] >= r["logoW"] * dpr * 0.98 and abs(r["logoW"] / r["logoH"] - 1259 / 742) < 0.03, f"{hw}px@{dpr}x logo sharp and in proportion")
        check(r["logoInside"], f"{hw}px logo fits inside the header bar or pill")
        check(not herr and not layout_ok(hp)["overflow"], f"{hw}px hero: no overflow, no console errors")
        if hw in (390, 1440):
            hp.screenshot(path=str(SHOTS / f"hero_banner_{hw}.png"))
        ctx.close()

    # 6d. Licensed reviews (licence 10 Dec 2026: independent-brand presentation, publisher not named).
    # Origin is still disclosed (another retailer, not EverMerry orders); no publisher identifiers anywhere.
    rp, _ = new_page(browser, 390)
    rp.goto(BASE + "/", wait_until="networkidle")
    rvs = rp.locator("[data-testid=reviews-list] > li")
    first = rvs.first.inner_text()
    check(rvs.count() == 6 and "Marion Anderson" in first and "I like this tree." in first and "November 24, 2025" in first,
          "licensed reviews shown newest first, text, name and date unchanged")
    check(rp.get_by_test_id("review-source").count() == 0 and "Real feedback on our Christmas trees." in rp.locator("#reviews").inner_text(),
          "cards carry no source label; EverMerry heading and subheading")
    summ = rp.get_by_test_id("reviews-summary").inner_text(); note = rp.get_by_test_id("reviews-attribution").inner_text()
    check("4.9" in summ and "9 reviews" in summ and "first published elsewhere" in note and "Standard 6 ft" in note and "retailer" not in note,
          "summary 4.9 from the 9 shown reviews, with one neutral line (no source named)")
    check("Verified purchase" not in rp.locator("#reviews").inner_text() and rp.get_by_text("Anonymous Customer").count() >= 1, "no verified badges; publisher placeholder names anonymized")
    html = rp.content()
    check(not any(t in html.lower() for t in ("aosom", "homcom", "1pesc9lhs0800", "830-871")), "no publisher name, URL, item number or SKU anywhere in the page")
    rp.get_by_test_id("reviews-more").click(); rp.wait_for_timeout(500)
    check(rvs.count() == 9 and "Joli sapin de Noel" in rp.locator("#reviews").inner_text(), "Show more reveals all 9 (French review kept in French)")
    rp.get_by_role("button", name="4 stars: 1 review, show only these").click(); rp.wait_for_timeout(500)
    check(rvs.count() == 1 and "Pre-lit Christmas Tree" in rvs.first.inner_text(), "rating filter shows the single 4-star review")
    ld = " ".join(rp.locator('script[type="application/ld+json"]').all_inner_texts())
    check("aggregateRating" not in ld and '"Review"' not in ld and '"review"' not in ld, "no review or rating schema markup")
    resp = rp.goto(BASE + "/dev/reviews-preview")
    check(resp.status == 404, f"reviews layout preview is not available in production ({resp.status})")
    rp.context.close()

    # 6e. One tree in two sizes plus independent optional accessories, through to the cart.
    SIZE = {"Standard 6 ft": ("$67.90", '47.2" × 47.2" × 72"'), "Large 7 ft": ("$83.90", '53.1" × 53.1" × 84"')}
    ACC = {"christmas-ornament-set": ("Christmas Ornament Set", "$16.90"),
           "illuminated-star-tree-topper": ("Illuminated Christmas Tree Star Topper", "$14.90"),
}
    for vw in (390, 1440):
        cp, cerr = new_page(browser, vw)
        cp.goto(BASE + "/", wait_until="networkidle")
        body_txt = cp.locator("body").inner_text()
        _ab = cp.get_by_test_id("announcement-bar").bounding_box()
        check("Christmas is here" not in body_txt and "Trees from $67.90" not in body_txt and abs(cp.locator("header").first.bounding_box()["y"] - (_ab["y"] + _ab["height"])) <= 0.5,
              f"{vw}px old announcement wording gone; the header starts right under the new bar")
        cp.evaluate("document.querySelector('#offer').scrollIntoView()")
        offer = cp.locator("#offer")
        price = cp.locator("#offer-price")
        size = lambda n: offer.locator("label", has_text=n).first.click()
        acc = lambda h: offer.locator(f"[data-accessory={h}]").click()
        boxes = offer.get_by_role("checkbox")

        # Section, cards and defaults.
        sec = cp.locator("#accessories")
        check(sec.get_by_role("heading", name="Make It Extra Special").is_visible(), f"{vw}px accessories section titled")
        check("Add optional finishing touches to your Christmas tree." in sec.inner_text(), f"{vw}px accessories intro text")
        y_size = offer.get_by_role("radio", name="Standard 6 ft").locator("xpath=..").bounding_box()["y"]
        check(sec.bounding_box()["y"] > y_size, f"{vw}px accessories sit below the size selector")
        check(boxes.count() == 3 and all(not boxes.nth(k).is_checked() for k in range(3)) and [offer.locator("[data-accessory]").nth(k).get_attribute("data-accessory") for k in range(3)] == ["christmas-ornament-set", "illuminated-star-tree-topper", "red-velvet-christmas-tree-skirt"] and offer.locator("[data-accessory=natural-decorative-pine-cones]").count() == 0 and offer.locator("[data-accessory=warm-white-led-string-lights]").count() == 0, f"{vw}px three accessory toggles in order, skirt third (no pine cone or LED lights upsell: both come with the tree), none preselected")
        for h, (name, pr) in ACC.items():
            card = offer.locator(f"[data-accessory={h}]")
            t = card.inner_text()
            img = card.locator("img")
            check(name in t and pr in t and img.count() == 1 and img.evaluate("i => i.complete && i.naturalWidth > 0") and f"/images/accessories/{h}" in img.get_attribute("src").replace("%2F", "/"), f"{vw}px {name} card: photo, name, description, {pr}")
            check(card.locator("[data-control]").inner_text().strip() == "Add", f"{vw}px {name} shows an Add control")
            check(card.get_attribute("data-pending-confirmation") is not None and "supplier confirmation" not in cp.locator("#offer").inner_text().lower() and cp.get_by_test_id("accessories-pending").count() == 0,
                  f"{vw}px {name}: pending status kept internally, no supplier warning shown to customers")
            bb = card.bounding_box()
            check(44 <= bb["height"] <= (112 if vw < 600 else 100) and bb["x"] >= 0 and bb["x"] + bb["width"] <= vw, f"{vw}px {name} row is compact ({bb['height']:.0f}px) and a large tap target")

        # Sizes.
        for n, (pr, dims) in SIZE.items():
            size(n)
            expect(price).to_contain_text(pr)
            check(dims in offer.get_by_test_id("offer-dimensions").inner_text(), f"{vw}px {n}: {pr} and {dims}")

        # Each accessory individually on the Standard tree, then removal.
        size("Standard 6 ft")
        for h, total in [("christmas-ornament-set", "$84.80"), ("illuminated-star-tree-topper", "$82.80")]:
            acc(h)
            expect(price).to_contain_text(total)
            check(offer.locator(f"[data-accessory={h}] [data-control]").inner_text().strip() == "Added" and ACC[h][0] in cp.get_by_test_id("accessory-announcer").inner_text(), f"{vw}px {ACC[h][0]}: selected state and confirmation")
            summ = offer.get_by_test_id("offer-summary").inner_text()
            check("Standard 6 ft tree + 1 accessory" in summ and "sr-only" not in (offer.locator("#offer-price").get_attribute("class") or ""), f"{vw}px Standard + {ACC[h][0]} = {total}: compact total shown")
            acc(h)
            expect(price).to_contain_text("$67.90")
            check("accessory" not in offer.get_by_test_id("offer-summary").inner_text() and "sr-only" in (offer.locator("#offer-price").get_attribute("class") or ""), f"{vw}px removing {ACC[h][0]} returns to $67.90; total hidden again (same as the price)")

        # All four; changing size keeps the selection.
        for h in ACC: acc(h)
        expect(price).to_contain_text("$99.70")
        check(True, f"{vw}px Standard + both accessories = $99.70")
        size("Large 7 ft")
        expect(price).to_contain_text("$115.70")
        check(all(boxes.nth(k).is_checked() for k in range(2)), f"{vw}px size change keeps both accessories (Large + both = $115.70)")
        acc("illuminated-star-tree-topper")
        expect(price).to_contain_text("$100.80")  # Large 7 ft $83.90 + ornaments
        acc("illuminated-star-tree-topper")
        expect(price).to_contain_text("$115.70")
        check(True, f"{vw}px removing and re-adding one accessory updates the total immediately")
        if vw in (390, 1440):
            sec.scroll_into_view_if_needed()
            cp.wait_for_timeout(500)
            cp.screenshot(path=str(SHOTS / f"accessories_{vw}.png"))

        # Separate cart lines: tree with size and dimensions, then each accessory.
        offer.get_by_role("button", name="Add to cart").click()
        drawer = cp.get_by_role("dialog", name=re.compile("Your cart"))
        expect(drawer).to_be_visible()
        lines = drawer.locator("li[data-line]")
        check(lines.count() == 3, f"{vw}px cart has 3 separate lines: tree + two accessories ({lines.count()})")
        tl = drawer.locator("li[data-line=tree]").inner_text()
        check("Premium Christmas Tree" in tl and "Size: Large 7 ft" in tl and '53.1" × 53.1" × 84"' in tl and "$83.90" in tl, f"{vw}px tree line: Large 7 ft, dimensions, $83.90")
        for h, (name, pr) in ACC.items():
            al = drawer.locator("li[data-line=accessory]", has_text=name)
            check(al.count() == 1 and pr in al.inner_text(), f"{vw}px accessory line: {name} {pr}")
        check(drawer.get_by_text("$115.70").first.is_visible(), f"{vw}px drawer subtotal $115.70 (sum of lines)")
        check("bundle" not in drawer.inner_text().lower(), f"{vw}px no bundle offer or price in the cart")
        check(all(not boxes.nth(k).is_checked() for k in range(2)), f"{vw}px accessory toggles reset after adding")
        cp.keyboard.press("Escape")
        expect(drawer).to_be_hidden()
        cp.wait_for_timeout(600)

        # Duplicates are prevented: accessories already in the cart can't be selected again.
        size("Standard 6 ft")
        check(all(boxes.nth(k).is_disabled() for k in range(2)) and "In cart" in offer.locator("[data-accessory=christmas-ornament-set]").inner_text(), f"{vw}px accessories already in the cart show 'In your cart' and can't be added twice")
        expect(price).to_contain_text("$67.90")
        offer.get_by_role("button", name="Add to cart").click()
        expect(drawer).to_be_visible()
        check(drawer.locator("li[data-line=tree]").count() == 2 and drawer.locator("li[data-line=accessory]").count() == 2 and drawer.locator("li[data-line=accessory]", has_text="Christmas Ornament Set").locator("text=$16.90").count() >= 1,
              f"{vw}px second tree size is its own line; each accessory still once")
        check(drawer.get_by_text("$183.60").first.is_visible(), f"{vw}px drawer subtotal $183.60 (7 ft $83.90 + 6 ft $67.90 + two accessories $31.80)")
        drawer.get_by_role("link", name="Review order and check out").click()
        cp.wait_for_url("**/cart")
        check(cp.get_by_text("$183.60").first.is_visible(), f"{vw}px order review subtotal $183.60")
        # Removing an accessory in the cart makes it selectable again.
        cp.locator("main").get_by_role("button", name="Remove Illuminated Christmas Tree Star Topper").click()
        check(cp.get_by_text("$168.70").first.is_visible(), f"{vw}px removing the star topper reduces the subtotal to $168.70")
        lo = layout_ok(cp)
        check(not cerr and not lo["overflow"], f"{vw}px accessory flow: no overflow, no console errors {cerr[:3]} {lo['overflow']}")
        cp.context.close()

    # 6f. Product information panel: overview, single-open accordion, keyboard, sizes.
    for vw in (390, 1440):
        ip, ierr = new_page(browser, vw)
        ip.goto(BASE + "/", wait_until="networkidle")
        info = ip.locator("#details")
        info.scroll_into_view_if_needed()
        ov = info.get_by_test_id("overview").inner_text()
        for t in ["17 lbs", "Full", "Modern", "6 watts"]:
            check(t in ov, f"{vw}px overview shows {t} for the 6 ft tree")
        cols = ip.evaluate("getComputedStyle(document.querySelector('[data-testid=overview]')).gridTemplateColumns.split(' ').length")
        check(cols == 2, f"{vw}px overview in two columns")
        btns = info.get_by_test_id("info-accordion").locator("h3 > button")
        names = [btns.nth(k).inner_text().strip() for k in range(btns.count())]
        check(names == ["Product Details", "Dimensions & Specifications", "Lighting & Features", "What's Included", "Setup & Care", "Returns & Warranty"], f"{vw}px accordion sections {names}")
        check(all(btns.nth(k).get_attribute("aria-expanded") == "false" for k in range(6)), f"{vw}px all sections collapsed by default")
        check(all(btns.nth(k).bounding_box()["height"] >= 44 for k in range(6)), f"{vw}px accordion rows are comfortable touch targets")
        check(all(ip.locator("#" + btns.nth(k).get_attribute("aria-controls")).get_attribute("role") == "region" for k in range(6)), f"{vw}px panels are labelled regions")
        for k in range(6):
            btns.nth(k).click()
            ip.wait_for_timeout(450)
            panel = ip.locator("#" + btns.nth(k).get_attribute("aria-controls"))
            openn = [btns.nth(x).get_attribute("aria-expanded") for x in range(6)].count("true")
            check(panel.is_visible() and panel.bounding_box()["height"] > 20 and openn == 1, f"{vw}px {names[k]} expands, one section open")
            check(btns.nth(k).locator("[data-plus]").get_attribute("data-plus") == "minus", f"{vw}px {names[k]} icon turns into a minus")
        btns.nth(5).click()
        ip.wait_for_timeout(450)
        check(btns.nth(5).get_attribute("aria-expanded") == "false" and not ip.locator("#" + btns.nth(5).get_attribute("aria-controls")).is_visible(), f"{vw}px section collapses again")
        # Content
        btns.nth(3).click(); ip.wait_for_timeout(450)
        inc = ip.locator("#" + btns.nth(3).get_attribute("aria-controls")).inner_text()
        check(all(x in inc for x in ["Artificial Christmas tree", "Stable tree stand", "40 decorative pine cones", "Instruction manual", "sold separately"]), f"{vw}px What's Included lists contents and separate accessories")
        btns.nth(5).click(); ip.wait_for_timeout(450)
        ret = ip.locator("#" + btns.nth(5).get_attribute("aria-controls"))
        check(ret.locator("[data-missing]").count() == 0 and "warranty" not in ret.inner_text().lower() and ret.get_by_role("link", name="Returns & Refunds Policy").get_attribute("href") == "/policies/returns",
              f"{vw}px Returns & Warranty: no placeholders, no supplier warranty promise, links to the Returns policy")
        # Keyboard: arrows move between headers, Enter toggles.
        btns.nth(0).focus(); ip.keyboard.press("ArrowDown")
        check(ip.evaluate("document.activeElement.textContent.trim()") == "Dimensions & Specifications", f"{vw}px ArrowDown moves to the next header")
        ip.keyboard.press("End")
        check(ip.evaluate("document.activeElement.textContent.trim()") == "Returns & Warranty", f"{vw}px End moves to the last header")
        ip.keyboard.press("Home"); ip.keyboard.press("Enter"); ip.wait_for_timeout(450)
        check(btns.nth(0).get_attribute("aria-expanded") == "true", f"{vw}px Enter opens a section")
        # 7 ft: 6 ft-only figures are not carried over.
        ip.locator("#offer label", has_text="Large 7 ft").first.click()
        ov7 = info.get_by_test_id("overview").inner_text()
        check("17 lbs" not in ov7 and "6 watts" not in ov7 and info.get_by_test_id("overview").locator("dt").count() == 2 and info.get_by_test_id("overview").locator("[data-missing]").count() == 0, f"{vw}px 7 ft overview omits the unconfirmed weight and wattage")
        btns.nth(1).click(); ip.wait_for_timeout(450)
        wd = ip.locator("#" + btns.nth(1).get_attribute("aria-controls")).inner_text()
        check('53.1" × 53.1" × 84"' in wd and '84" (7 ft)' in wd, f"{vw}px 7 ft dimensions, height and diameter")
        btns.nth(2).click(); ip.wait_for_timeout(450)
        ft = ip.locator("#" + btns.nth(2).get_attribute("aria-controls"))
        check("350 LED" not in ft.inner_text() and "40 decorative pine cones" not in ft.inner_text().lower() and "40 pine cones" not in ft.inner_text().lower(),
              f"{vw}px 6 ft-only figures (350 LEDs, 40 pine cones) are not shown for 7 ft")
        det7 = ip.locator("#offer").inner_text() + info.inner_text()
        check("40 decorative pine cones" not in det7, f"{vw}px 7 ft: no pine cone count claimed")
        ip.locator("#offer label", has_text="Standard 6 ft").first.click()
        ftt = ft.inner_text()
        check("350 LED" in ftt and "11 preset modes" in ftt and "1,078" in ftt and "Pine cones" in ftt and "40 included" in ftt and not any(x in ftt.lower() for x in ["remote", "timer", "dimming"])
              and "awaiting confirmation" not in ip.locator("main").inner_text().lower() and ip.locator("main [data-missing]").count() == 0,
              f"{vw}px 6 ft shows only supplier-listed figures; no placeholders on the product page")
        btns.nth(0).click(); ip.wait_for_timeout(450)
        pd = ip.locator("#" + btns.nth(0).get_attribute("aria-controls")).inner_text()
        page_txt = ip.locator("main").inner_text()
        check("Includes 40 decorative pine cones." in pd and "$8.90" not in page_txt and "Natural Decorative Pine Cones" not in page_txt
              and not any(x in page_txt.lower() for x in ["pine cones, sold separately", "pine cones are optional", "and pine cones are"]),
              f"{vw}px 6 ft: 40 pine cones stated as included; no pine cone upsell or 'sold separately' wording")
        # Typography and surfaces.
        ty = ip.evaluate("""() => { const b = document.querySelector('[data-testid=info-accordion] h3 button'); const cs = getComputedStyle(b);
          const acc = getComputedStyle(document.querySelector('[data-testid=info-accordion]'));
          const a_ = document.querySelector('[data-testid=info-accordion]');
          return { font: cs.fontFamily, color: cs.color, size: parseFloat(cs.fontSize), bg: acc.backgroundColor, shadow: acc.boxShadow, glass: a_.classList.contains('glass'),
                   blur: acc.backdropFilter || acc.webkitBackdropFilter,
                   sec: getComputedStyle(document.querySelector('#offer')).backgroundColor }; }""")
        check("Manrope" in ty["font"] and ty["color"] == "rgb(29, 74, 58)" and ty["size"] >= 17, f"{vw}px Manrope forest-green accordion headings ({ty['size']}px)")
        ui = ip.evaluate("""() => ['#offer-title', '#tree-price span', '#offer legend', '#accessories-title'].map(s => { const cs = getComputedStyle(document.querySelector(s)); return [cs.fontFamily, cs.fontWeight]; })""")
        check(all("Manrope" in f for f, _ in ui) and ui[0][1] == "600" and ui[1][1] == "500", f"{vw}px purchase interface uses Manrope (title 600, price 500)")
        alpha = float((re.findall(r"[\d.]+", ty["bg"]) + ["1"])[3]) if ty["bg"].startswith("rgba") else 1.0
        check(ty["glass"] and "blur" in (ty["blur"] or "") and 0.3 < alpha < 0.95 and ty["shadow"] != "none" and ty["sec"] == "rgb(250, 249, 245)", f"{vw}px translucent glass panel on #FAF9F5 ({ty['bg']})")
        # Purchasing still works.
        ip.locator("[data-accessory=illuminated-star-tree-topper]").click()
        expect(ip.locator("#offer-price")).to_contain_text("$82.80")
        ip.locator("#offer").get_by_role("button", name="Add to cart").click()
        dr = ip.get_by_role("dialog", name=re.compile("Your cart"))
        expect(dr).to_be_visible()
        check(dr.locator("li[data-line]").count() == 2 and dr.get_by_text("$82.80").first.is_visible(), f"{vw}px purchase flow intact (tree + star topper, $82.80)")
        ip.keyboard.press("Escape"); ip.wait_for_timeout(600)
        check(not ierr and not layout_ok(ip)["overflow"], f"{vw}px details panel: no overflow, no console errors")
        btns.nth(1).click(); ip.wait_for_timeout(500)
        info.screenshot(path=str(SHOTS / f"product_info_{vw}.png"))
        ip.context.close()

    # 6g. Purchase column: order, genuine rating, reviews, payment display, delivery estimator, size cards.
    for vw in (390, 768, 1440):
        gp, gerr = new_page(browser, vw)
        gp.goto(BASE + "/", wait_until="networkidle")
        offer = gp.locator("#offer")
        y = lambda loc: loc.first.bounding_box()["y"]
        seq = [("title", offer.locator("#offer-title")), ("rating", gp.get_by_test_id("rating-line")),
               ("size", offer.get_by_role("radio", name="Standard 6 ft").locator("xpath=..")), ("tree price", offer.locator("#tree-price")),
               ("delivery", gp.get_by_test_id("delivery-estimator")), ("accessories", gp.locator("#accessories")),
               ("purchase", gp.get_by_test_id("purchase")), ("add", offer.get_by_role("button", name="Add to cart"))]
        ys = [y(l) for _, l in seq]
        check(ys == sorted(ys), f"{vw}px purchase order: " + " → ".join(n for n, _ in seq))
        check(offer.locator("#tree-price").inner_text().startswith("$67.90") and "Includes the tree with built-in LED lights, its stand and 40 decorative pine cones." in offer.locator("#tree-price").inner_text(), f"{vw}px one price under the sizes, with what it includes")
        sizes_ = offer.locator("fieldset", has=gp.get_by_text("Choose Your Size", exact=True))
        check(sizes_.count() == 1 and sizes_.get_by_role("radio").count() == 2 and "$" not in sizes_.inner_text(), f"{vw}px 'Choose Your Size' cards, no prices inside them")
        check('47.2" × 47.2" × 72"' in sizes_.inner_text() and '53.1" × 53.1" × 84"' in sizes_.inner_text(), f"{vw}px dimensions shown as secondary text on both cards")
        big = gp.evaluate("""() => [...document.querySelectorAll('#offer *')].filter(e => e.children.length === 0 && /\\$67\\.90/.test(e.textContent)
            && parseFloat(getComputedStyle(e).fontSize) >= 28 && e.getBoundingClientRect().width > 0).length""")
        check(big == 1, f"{vw}px the tree price appears prominently only once ({big})")
        sizes_.locator("label", has_text="Large 7 ft").click()
        check(offer.locator("#tree-price").inner_text().startswith("$83.90") and "glass-pine" in (sizes_.locator("label", has_text="Large 7 ft").get_attribute("class") or ""), f"{vw}px choosing Large updates the price and highlights the card")
        sizes_.locator("label", has_text="Standard 6 ft").click()
        tot = offer.locator("#offer-price")
        hidden_ = lambda: "sr-only" in (tot.get_attribute("class") or "")
        check(hidden_(), f"{vw}px no separate total while it would only repeat the tree price")
        offer.get_by_role("button", name="Increase quantity").click()
        expect(tot).to_contain_text("$135.80")
        check(not hidden_() and "× 2" in gp.get_by_test_id("offer-summary").inner_text(), f"{vw}px quantity 2: compact total $135.80 appears by Add to cart")
        offer.get_by_role("button", name="Decrease quantity").click()
        expect(tot).to_contain_text("$67.90")
        ab = offer.get_by_role("button", name="Add to cart").bounding_box(); qb = offer.get_by_role("group", name=re.compile("Quantity")).bounding_box()
        side = abs((ab["y"] + ab["height"] / 2) - (qb["y"] + qb["height"] / 2)) < 2 and ab["width"] > qb["width"]
        stacked = ab["y"] >= qb["y"] + qb["height"] and ab["width"] > qb["width"] * 1.8
        wide_ = gp.get_by_test_id("purchase").bounding_box()["width"] >= 352
        check(side if wide_ else stacked, f"{vw}px quantity and Add to cart {'side by side' if wide_ else 'stacked, button full width'}, the button leading")
        acc_h = gp.locator("#accessories").bounding_box()["height"]
        check(acc_h < (650 if vw < 1000 else 480), f"{vw}px compact accessory section ({acc_h:.0f}px tall)")
        # Rating: no stars or numbers without genuine reviews; the link reaches the reviews section.
        rl = gp.get_by_test_id("rating-line")
        rlt = rl.inner_text()
        check(rl.get_attribute("data-has-reviews") == "true" and "4.9 ★" in rlt and "9 product reviews" in rlt and " on " not in rlt.split("product reviews")[1].split("·")[0], f"{vw}px rating under the title: 4.9 ★ | 9 product reviews, no publisher named")
        rl.get_by_role("link", name="Read customer reviews").click()
        gp.wait_for_timeout(900)
        top = gp.locator("#reviews").bounding_box()["y"]
        check(gp.url.endswith("#reviews") and -5 < top < 200, f"{vw}px 'Read customer reviews' scrolls to the reviews section")
        rv = gp.locator("#reviews")
        check(rv.get_by_role("heading", name="Customer Reviews").is_visible() and gp.get_by_test_id("reviews-empty").count() == 0 and gp.get_by_test_id("reviews-summary").is_visible(),
              f"{vw}px Customer Reviews section shows the licensed reviews")
        # Shop Pay: Shopify is not connected, so no payment promise or Shop Pay badge.
        check(gp.get_by_test_id("payment-info").count() == 0 and gp.locator("img[src*=shop-pay]").count() == 0 and "Shop Pay" not in gp.locator("body").inner_text(),
              f"{vw}px Shop Pay is not shown while the checkout can't confirm it")
        # Delivery estimator (dismiss the cookie banner first so it can't cover the button).
        if gp.get_by_role("button", name="Reject non-essential").count():
            gp.get_by_role("button", name="Reject non-essential").first.click()
        est = gp.get_by_test_id("delivery-estimator")
        inp = est.get_by_role("textbox", name="Postal code")
        btn = est.get_by_role("button", name="Check Delivery")
        res = gp.get_by_test_id("delivery-result")
        check(inp.get_attribute("placeholder") == "Enter your postal code (e.g. M2N 6X7)" and est.get_by_role("heading", name="Check Delivery Availability").count() == 1, f"{vw}px estimator heading, placeholder and button")
        # Toronto result depends on Toronto local time at the moment of the check (fixed-time cases: tests/sameday_check.py).
        from zoneinfo import ZoneInfo
        from datetime import datetime as _dt
        _before = _dt.now(ZoneInfo("America/Toronto")).hour < 12
        TOR = "same-day" if _before else "same-day-after-cutoff"
        TOR_T1 = "Great news! Same-day delivery may be available for your area when you order before 12 PM." if _before else "Great news! We deliver to your area."
        TOR_T2 = "Orders placed after 12 PM are estimated to arrive within 2 calendar days."
        cases = [("M2N 6X7", TOR, TOR_T1, TOR_T2),
                 ("m2n6x7", TOR, "Great news!", "Free standard delivery."),
                 ("L3R2G6", "farther", "Great news! We deliver to your area.", "Estimated delivery: 1–3 calendar days after purchase."),
                 ("V6B 1A1", "unlisted", "We can't confirm delivery to V6B 1A1 online yet. Please contact us and we'll check your area for you.", ""),
                 ("M2N 6X", "invalid", "valid Canadian postal code", ""),
                 ("D1A 1A1", "invalid", "", "")]
        for code, state, t1, t2 in cases:
            btn.evaluate("e => e.scrollIntoView({ block: 'center' })")  # keep it clear of the floating header
            inp.fill(code); btn.click()
            expect(res.locator(f"[data-state={state}]")).to_have_count(1)
            st_ = res.locator("[data-state]")
            text = res.inner_text()
            ok = st_.count() == 1 and st_.get_attribute("data-state") == state and t1 in text.replace("complete ", "valid ") and t2 in text
            check(ok, f"{vw}px postal code {code!r} → {state}")
        inp.fill("m2n6x7"); btn.click()
        expect(res.locator(f"[data-state={TOR}]")).to_have_count(1)
        check(inp.input_value() == "M2N 6X7" and "confirmed at checkout" in res.inner_text().lower(), f"{vw}px code normalized to 'M2N 6X7'; confirmed at checkout")
        inp.fill("L3R 2G6"); btn.click()
        expect(res.locator("[data-state=farther]")).to_have_count(1)
        check(res.locator("[data-state]").get_attribute("data-state") == "farther", f"{vw}px editing a validated code and checking again updates the result")
        gp.reload(wait_until="networkidle")
        est = gp.get_by_test_id("delivery-estimator")
        check(est.get_by_role("textbox", name="Postal code").input_value() == "L3R 2G6" and gp.get_by_test_id("delivery-result").locator("[data-state=farther]").count() == 1,
              f"{vw}px checked postal code is remembered for the session")
        est.scroll_into_view_if_needed(); gp.wait_for_timeout(500)  # let the scroll-driven rise-in settle
        ib = est.get_by_role("textbox", name="Postal code").bounding_box(); bb_ = est.get_by_role("button", name="Check Delivery").bounding_box()
        eb = est.locator("form").bounding_box()
        stacked = ib["width"] > eb["width"] * 0.95 and bb_["y"] > ib["y"] + 40
        inline = abs(ib["y"] - bb_["y"]) < 2 and ib["width"] >= 240
        check(ib["height"] >= 44 and bb_["height"] >= 44 and (stacked if vw < 600 else (stacked or inline)), f"{vw}px estimator layout: {'stacked, full-width input' if stacked else 'one line' if inline else 'cramped'} ({ib['width']:.0f}px input)")
        # Cart still works with the new layout.
        gp.locator("[data-accessory=illuminated-star-tree-topper]").click()
        expect(offer.locator("#offer-price")).to_contain_text("$82.80")
        offer.get_by_role("button", name="Add to cart").click()
        dr = gp.get_by_role("dialog", name=re.compile("Your cart"))
        expect(dr).to_be_visible()
        check(dr.locator("li[data-line]").count() == 2, f"{vw}px tree and accessory are separate cart lines")
        gp.keyboard.press("Escape"); gp.wait_for_timeout(500)
        check(not gerr and not layout_ok(gp)["overflow"], f"{vw}px purchase column: no overflow, no console errors")
        if vw in (390, 1440):
            gp.reload(wait_until="networkidle")
            gp.add_style_tag(content="header,.fixed{display:none!important}")
            col = gp.locator("#offer-title").locator("xpath=../..")
            col.screenshot(path=str(SHOTS / f"purchase_{vw}.png"))
            gp.locator("#reviews").screenshot(path=str(SHOTS / f"reviews_{vw}.png"))
        gp.context.close()

    # 6i. Accessory upsells float together as glass bubbles; motion never blocks selection.
    for vw in (390, 768, 1440):
        fp, ferr = new_page(browser, vw, still=False)
        fp.goto(BASE + "/", wait_until="networkidle")
        fp.evaluate("document.querySelector('#accessories-title').scrollIntoView({block:'center'})"); fp.wait_for_timeout(900)
        fl = fp.evaluate("""() => [...document.querySelectorAll('#offer .float-item')].map(e => { const c = getComputedStyle(e); return [c.animationName, c.animationDelay, c.animationDuration]; })""")
        check(len(fl) == 3 and all(n.startswith("em-float") for n, _, _ in fl) and len({d for _, d, _ in fl}) == 3 and all(du == "3.6s" for _, _, du in fl),
              f"{vw}px all three accessory cards float on one 3.6s rhythm with staggered phases")
        t1 = fp.evaluate("getComputedStyle(document.querySelector('#offer .float-item')).transform"); fp.wait_for_timeout(700)
        t2 = fp.evaluate("getComputedStyle(document.querySelector('#offer .float-item')).transform")
        m = [float(x) for x in t2.replace("matrix(", "").rstrip(")").split(",")] if t2.startswith("matrix(") else [1, 0, 0, 1, 0, 0]
        check(t1 != t2 and abs(m[5]) <= 4.01 and 0.999 <= m[0] <= 1.0121, f"{vw}px float is subtle (≤4px, ≤1.2% scale): {t2}")
        card = fp.locator("[data-accessory=illuminated-star-tree-topper]")
        bb = card.bounding_box()
        fp.mouse.move(bb["x"] + bb["width"] * 0.4, bb["y"] + bb["height"] / 2); fp.wait_for_timeout(450)
        if vw == 1440:
            hv = fp.evaluate("""() => { const l = document.querySelector('[data-accessory=illuminated-star-tree-topper]'); const li = l.closest('li');
              const m = new DOMMatrix(getComputedStyle(l).transform); return [m.a, getComputedStyle(li).zIndex, getComputedStyle(li).animationPlayState]; }""")
            check(1.03 <= hv[0] <= 1.045 and hv[1] == "2" and hv[2] == "paused", f"{vw}px hover lifts the card above its neighbours ({hv[0]:.3f}×) and pauses its float")
        fp.mouse.click(bb["x"] + bb["width"] * 0.4, bb["y"] + bb["height"] / 2); fp.wait_for_timeout(400)
        added = card.locator("[data-control]").inner_text().strip()
        tot = fp.locator("#offer-price").inner_text()
        check(added == "Added" and "$82.80" in tot, f"{vw}px a real click on a floating card selects it (Added, total $82.80)")
        fp.mouse.click(bb["x"] + bb["width"] * 0.4, bb["y"] + bb["height"] / 2); fp.wait_for_timeout(400)
        check(card.locator("[data-control]").inner_text().strip() == "Add", f"{vw}px clicking again removes the accessory")
        check(not ferr and not fp.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px floating cards: no overflow, no console errors")
        fp.context.close()
    rmc = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); rmp = rmc.new_page()
    rmp.goto(BASE + "/", wait_until="networkidle")
    check(rmp.evaluate("[...document.querySelectorAll('#offer .float-item')].every(e => getComputedStyle(e).animationName === 'none')"), "reduced motion: accessory float is off")
    rmc.close()

    # 6j. Location section (city level, no invented warehouse) and SEO.
    for vw in (390, 768, 1024, 1440):
        lp_, lerr = new_page(browser, vw)
        lp_.goto(BASE + "/", wait_until="networkidle")
        order = lp_.evaluate("[...document.querySelectorAll('#details, #location, #reviews')].map(e => e.id)")
        lp_.locator("#location").scroll_into_view_if_needed(); lp_.wait_for_timeout(1500)
        mp = lp_.get_by_test_id("location-map"); txt = lp_.locator("#location").inner_text()
        check(order == ["details", "location", "reviews"], f"{vw}px order: product information → location → reviews")
        # Google Maps embed (this sandbox can't reach Google, so the frame's contents are checked in a real browser instead).
        fr = lp_.locator("#location iframe")
        src = fr.get_attribute("src") or ""
        check(mp.get_attribute("data-map") == "google" and fr.count() == 1 and src.startswith("https://www.google.com/maps")
              and ("output=embed" in src or "/maps/embed/v1/place" in src), f"{vw}px Google Maps embed in the map frame ({src[:60]})")
        check("139%20Main%20St%20Unionville%2C%20Markham%2C%20ON%2C%20Canada" in src and fr.get_attribute("loading") == "lazy"
              and "Google Map showing EverMerry" in (fr.get_attribute("title") or ""), f"{vw}px map shows the address, loads lazily, has a title")
        fb = fr.bounding_box(); mb = mp.bounding_box()
        check(abs(fb["width"] - mb["width"]) <= 2.5 and abs(fb["height"] - mb["height"]) <= 2.5 and mb["height"] >= 200, f"{vw}px map fills its rounded frame ({mb['width']:.0f}×{mb['height']:.0f})")
        dirs = lp_.get_by_test_id("location-directions")
        check(dirs.get_attribute("href") == "https://www.google.com/maps/dir/?api=1&destination=139%20Main%20St%20Unionville%2C%20Markham%2C%20ON%2C%20Canada" and dirs.get_attribute("target") == "_blank",
              f"{vw}px Get Directions opens Google Maps directions in a new tab")
        check("Markham, Ontario, Canada" in txt and "L3R 2G6" in txt and "M3R" not in lp_.locator("body").inner_text(), f"{vw}px address shown as confirmed (L3R 2G6)")
        html_ = lp_.content().lower()
        check(not any(t in html_ for t in ("leaflet", "openstreetmap", "tile.openstreetmap", "map-fallback")), f"{vw}px no Leaflet, OpenStreetMap or old fallback left in the page")
        check(not lerr and not lp_.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px location section: no overflow, no console errors")
        lp_.context.close()
    sp, _ = new_page(browser, 1440)
    sp.goto(BASE + "/", wait_until="networkidle")
    sd = json.loads(sp.locator("[data-testid=structured-data]").inner_text())
    prod = next(x for x in sd if x["@type"] == "Product")
    check(sorted(o["price"] for o in prod["offers"]) == ["67.90", "83.90"] and all(o["priceCurrency"] == "CAD" for o in prod["offers"]) and "aggregateRating" not in prod and "review" not in prod,
          "structured data: Product offers $67.90 / $83.90 CAD, no rating or review markup")
    check(sp.locator("link[rel=canonical]").count() == 1 and sp.locator("meta[property='og:image']").count() == 1 and "across Canada" not in (sp.locator("meta[name=description]").get_attribute("content") or ""),
          "canonical, Open Graph image, description without unconfirmed coverage")
    rb = p.request.new_context().get(BASE + "/robots.txt").text(); sm = p.request.new_context().get(BASE + "/sitemap.xml").text()
    check("Disallow: /cart" in rb and "sitemap.xml" in rb and "/policies/returns" in sm and "/cart" not in sm, "robots.txt and sitemap.xml")
    sp.context.close()

    # 6h. Contact details on the contact page and legal pages.
    for vw in (390, 1440):
        kp, kerr = new_page(browser, vw)
        kp.goto(BASE + "/contact", wait_until="networkidle")
        body = kp.locator("main").inner_text()
        check(kp.get_by_role("heading", level=1, name="We're Here to Help").is_visible(), f"{vw}px contact heading")
        check("Have a question about your Christmas tree, an order or delivery?" in body, f"{vw}px contact introduction")
        tel = kp.locator("main a[href^='tel:']")
        check(tel.count() == 1 and tel.get_attribute("href") == "tel:+14377799662" and tel.inner_text() == "+1 (437) 779-9662", f"{vw}px clickable telephone link")
        check("139 Main Street, Unionville, Markham, Ontario, L3R 2G6, Canada" in body and "Monday–Friday, 9:00 AM–5:00 PM Eastern Time" in body and "EverMerry" in body, f"{vw}px address, hours and business name")
        check("For questions about an order, please include your order number so we can assist you more efficiently." in body, f"{vw}px order support note")
        check(kp.locator("main a[href^='mailto:']").count() == 0 and "@" not in body and "email" not in body.lower(), f"{vw}px no email address, field or placeholder")
        check(not kerr and not layout_ok(kp)["overflow"], f"{vw}px contact page: no overflow, no console errors")
        if vw == 390:
            kp.screenshot(path=str(SHOTS / "contact_390.png"), full_page=True)
        kp.context.close()
    lp, _ = new_page(browser, 1440)
    for path in ["/policies/privacy", "/policies/returns", "/policies/shipping", "/policies/terms", "/policies/cancellation"]:
        lp.goto(BASE + path, wait_until="networkidle")
        t = lp.locator("main").inner_text()
        check("+1 (437) 779-9662" in t and "support email" not in t.lower(), f"{path}: telephone contact, no email placeholder")
    lp.goto(BASE + "/policies/privacy", wait_until="networkidle")
    check("telephone at +1 (437) 779-9662" in lp.locator("main").inner_text(), "privacy requests by telephone")
    _legal = lp.locator("main").inner_text()
    check("EverMerry, 139 Main Street" in _legal and not re.search(r"\b(Inc|Ltd|Limited|Corp|Corporation|LLC)\b\.?", _legal) and "To be confirmed: legal business name" not in _legal,
          "no invented legal business name: identified by the operating name until the legal name is confirmed")
    lp.context.close()

    # Global audit: no obsolete price anywhere customer-facing.
    ap, _ = new_page(browser, 1440)
    for path in PAGES:
        ap.goto(BASE + path, wait_until="networkidle")
        html = ap.content()
        bad = [x for x in ["$39.90", "$60.00", "$94.70", "$127.90", "$97.90", "$127.60", "$97.10", "$150.70"] if x in html]
        check(not bad, f"no obsolete prices on {path} {bad}")
        body_ = ap.locator("body").inner_text().lower()
        check("complete christmas bundle" not in body_ and "multicolor christmas lights" not in body_, f"no bundle or retired accessory on {path}")
    ap.context.close()

    # 7. Quantity, add to cart, animated drawer, keyboard close.
    page.locator("#offer").get_by_role("button", name="Increase quantity").click()
    expect(page.locator("#offer-price")).to_contain_text("$135.80")
    page.locator("#offer").get_by_role("button", name="Add to cart").click()
    drawer = page.get_by_role("dialog", name=re.compile("Your cart"))
    expect(drawer).to_be_visible()
    check(drawer.get_by_text("$135.80").first.is_visible(), "drawer shows 2 trees (6 ft), $135.80")
    page.keyboard.press("Escape")
    expect(drawer).to_be_hidden()
    check(page.get_by_role("button", name=re.compile(r"Open cart, 2 items")).is_visible(), "header cart count shows 2")

    # 8. Sticky purchase bar on mobile.
    page.evaluate("window.scrollTo(0, document.querySelector('#arrival').offsetTop)")
    page.wait_for_timeout(700)
    bar = page.get_by_role("button", name=re.compile(r"Add Premium Christmas Tree, Standard 6 ft to cart"))
    check(bar.is_visible(), "sticky add-to-cart appears after the offer")
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(700)
    check(not bar.is_visible(), "sticky bar hides at the footer")
    check(not errors, f"no console errors during the flow {errors[:2]}")

    # 9. Cart page: update, accessory line, checkout (unconfigured), remove.
    page.get_by_role("button", name=re.compile("Open cart")).click()
    page.get_by_role("link", name="Review order and check out").click()
    page.wait_for_url("**/cart")
    check(page.get_by_text("$135.80").first.is_visible(), "cart page subtotal $135.80")
    page.locator("main").get_by_role("button", name="Increase quantity").first.click()
    check(page.get_by_text("$203.70").first.is_visible(), "quantity update recalculates subtotal ($203.70)")
    check(page.get_by_role("button", name="Switch to the bundle").count() == 0, "no bundle upgrade on the cart page")
    page.get_by_role("button", name="Continue to Checkout").click()
    expect(page.locator("p[role=alert]")).to_contain_text("not open yet")
    check(page.url.endswith("/cart"), "unconfigured checkout does not redirect or simulate a purchase")
    page.locator("main").get_by_role("button", name=re.compile("^Remove")).first.click()
    check(page.get_by_text("Your cart is empty").is_visible(), "remove empties cart")
    page.context.close()

    # 11. Old product URLs redirect to the offer.
    page, _ = new_page(browser, 390)
    page.goto(BASE + "/products/premium-christmas-tree", wait_until="networkidle")
    check(page.url.rstrip("/").endswith("3100") or page.url.endswith("/#offer") or page.url.endswith("/"), f"product URL redirects to the sales page ({page.url})")
    page.context.close()

    # 12. Broken internal links.
    page, _ = new_page(browser, 1440)
    seen, links = set(), set()
    for path in PAGES:
        page.goto(BASE + path, wait_until="networkidle")
        for href in page.eval_on_selector_all("a[href]", "els => els.map(e => e.getAttribute('href'))"):
            if href.startswith("/"):
                links.add(href.split("#")[0] or "/")
    for href in sorted(links):
        status = page.request.get(BASE + href).status
        check(status == 200, f"link {href} -> {status}")
    page.context.close()

    # 13. API guards.
    req = p.request.new_context()
    check(req.post(BASE + "/api/shopify/webhooks/orders-paid", data="{}").status == 401, "webhook rejects unsigned requests")
    check(req.post(BASE + "/api/meta/events", data={"name": "Purchase"}).status in (204, 400), "browser cannot send Purchase")

    browser.close()

print(f"\n{len(failures)} failure(s)")
sys.exit(1 if failures else 0)
