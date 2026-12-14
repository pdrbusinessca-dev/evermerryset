# Announcement bar: content, seamless loop, speed, no layout shift/overflow, pause, reduced motion, header intact.
# Run against `next start -p 3100`.
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
import io, re, urllib.request
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
MSGS = ["BEST CHRISTMAS TREE DEALS IN TORONTO", "FAST DELIVERY ACROSS TORONTO & GTA", "SAME-DAY EXPRESS AVAILABLE IN ELIGIBLE TORONTO AREAS"]
WIDTHS = ((1440, 900), (1024, 768), (768, 1024), (430, 932), (390, 844), (375, 812))
PAGES = ["/", "/delivery", "/faq", "/contact", "/cart", "/policies/shipping"]

# Server HTML: the bar is rendered before hydration (no shift), once, before the header.
html = urllib.request.urlopen(B + "/").read().decode()
ok(html.count('data-testid="announcement-bar"') == 1 and html.index('data-testid="announcement-bar"') < html.index("site-header"), "server HTML: one bar, before the header")
ok("BRING THE MAGIC OF CHRISTMAS HOME" not in html.split('data-testid="announcement-bar"')[1].split("site-header")[0].upper(), "bar has no 'Bring the Magic of Christmas Home'")

# Contrast: ivory text on the bar's lightest backdrop (forest + glass highlight).
def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def shot(loc):
    return Image.open(io.BytesIO(loc.screenshot(animations="allow"))).convert("RGB")

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vw, vh in WIDTHS:
        ctx = b.new_context(viewport={"width": vw, "height": vh}, has_touch=vw < 1024); ctx.add_init_script(INIT)
        ctx.add_init_script("window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})")
        p = ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        for path in PAGES:
            p.goto(B + path, wait_until="networkidle")
            ok(p.get_by_test_id("announcement-bar").count() == 1, f"{vw}px {path}: exactly one announcement bar")
            ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px {path}: no horizontal overflow")
        p.goto(B + "/", wait_until="networkidle"); p.wait_for_timeout(1500)
        bar = p.get_by_test_id("announcement-bar"); bb = bar.bounding_box()
        ok(bb["y"] == 0 and bb["width"] == vw and bb["height"] == (40 if vw >= 640 else 38), f"{vw}px bar at the top, full width, {bb['height']}px")
        ok(p.evaluate("window.__cls") < 0.01, f"{vw}px no layout shift on load (CLS {p.evaluate('window.__cls'):.4f})")
        # Content: the three messages once for assistive tech; every visual copy is the same three, in order.
        ok([t.strip().upper() for t in bar.locator("ul.sr-only li").all_inner_texts()] == MSGS, f"{vw}px screen readers get the three messages once")
        seqs = p.evaluate("[...document.querySelectorAll('.ann-seq')].map(u=>[...u.querySelectorAll('.ann-text')].map(s=>s.textContent))")
        ok(len(seqs) == 4 and all(s == MSGS for s in seqs), f"{vw}px every loop copy is exactly the three messages ({len(seqs)} copies)")
        ok(p.evaluate("document.querySelector('.ann-marquee').getAttribute('aria-hidden')") == "true", f"{vw}px moving copies hidden from assistive tech")
        # Seamless loop: halves identical in width; one frame before the loop ends looks like the start.
        halves = p.evaluate("[...document.querySelectorAll('.ann-half')].map(h=>h.getBoundingClientRect().width)")
        tw = p.evaluate("document.querySelector('.ann-track').getBoundingClientRect().width")
        ok(abs(halves[0] - halves[1]) < 0.01 and abs(tw - 2 * halves[0]) < 0.5 and halves[0] >= vw, f"{vw}px halves equal ({halves[0]:.1f}px, ≥ viewport), track = two halves")
        dur = float(p.evaluate("getComputedStyle(document.querySelector('.ann-track')).animationDuration").rstrip("s"))
        ok(abs(halves[0] / dur - 34) < 0.6, f"{vw}px constant speed {halves[0] / dur:.1f}px/s over a {dur:.0f}s loop")
        vp = bar.locator(".ann-marquee")
        def at(t):
            p.evaluate(f"""document.querySelector('.ann').getAnimations({{subtree:true}}).forEach(a=>{{a.pause(); a.currentTime = a.effect.target.classList.contains('ann-track') ? {t} : 0}})""")
            p.wait_for_timeout(100); return shot(vp)
        diff = lambda a, c: sum(ImageChops.difference(a, c).convert("L").histogram()[40:])
        F = 1000 / 60  # one frame
        wrap = diff(at(dur * 1000 - F), at(0))              # last frame of a loop -> first frame of the next
        normal = max(diff(at(t), at(t + F)) for t in (dur * 210, dur * 470, dur * 730))  # ordinary consecutive frames
        ok(wrap <= normal * 1.5 + 50, f"{vw}px loop point looks like any other frame (changed px {wrap} vs {normal} between ordinary frames)")
        # Geometry of the wrap: at the end, the second copy sits exactly where the first one started.
        pos = lambda: p.evaluate("[...document.querySelectorAll('.ann-marquee .ann-text')].map(s=>s.getBoundingClientRect().left)")
        at(0); x0 = pos(); at(dur * 1000 - 1); x1 = pos(); n = len(x0) // 2
        drift = max(abs(x1[n + i] - (x0[i] - 34 * 0.001)) for i in range(n))
        ok(drift < 0.2, f"{vw}px seam: second half lands on the first half's start (max error {drift:.3f}px)")
        # No message readable twice at once (sampled over a full loop), up to 1440px.
        if vw <= 1440:
            dup = 0
            for k in range(24):
                p.evaluate(f"document.querySelector('.ann-track').getAnimations().forEach(a=>{{a.currentTime = {dur * 1000 * k / 24}}})")
                seen = p.evaluate("""(()=>{const v=document.querySelector('.ann-marquee').getBoundingClientRect();
                    return [...document.querySelectorAll('.ann-marquee .ann-text')].filter(s=>{const r=s.getBoundingClientRect(); return r.left>=v.left+48 && r.right<=v.right-48}).map(s=>s.textContent)})()""")
                dup += len(seen) != len(set(seen))
            ok(dup == 0, f"{vw}px no message fully readable twice at the same time (24 samples)")
        # Motion stays on the compositor: transform and opacity only.
        props = p.evaluate("""[...new Set(document.querySelector('.ann').getAnimations({subtree:true}).flatMap(a=>a.effect.getKeyframes().flatMap(k=>Object.keys(k))))]""")
        ok(set(props) <= {"offset", "easing", "composite", "computedOffset", "transform", "opacity"}, f"{vw}px bar animates transform/opacity only {sorted(props)}")
        p.evaluate("document.querySelector('.ann').getAnimations({subtree:true}).forEach(a=>a.play())")
        # Contrast from real pixels: hide the text and sparkles, find the brightest backdrop over the glows' whole drift.
        if vw in (1440, 390):
            rows = p.evaluate("(()=>{const v=document.querySelector('.ann-marquee').getBoundingClientRect(), t=document.querySelector('.ann-marquee .ann-text').getBoundingClientRect(); return [Math.floor(t.top-v.top), Math.ceil(t.bottom-v.top)]})()")
            p.add_style_tag(content=".ann-text,.ann-star{visibility:hidden!important}")
            peak = 0.0
            for frac in (0, 0.25, 0.5, 0.75, 1):
                p.evaluate(f"document.querySelector('.ann').getAnimations({{subtree:true}}).forEach(a=>{{a.pause(); const d=a.effect.getComputedTiming().duration; a.currentTime = d*{frac}}})")
                p.wait_for_timeout(80)
                img = shot(bar.locator(".ann-viewport.ann-marquee"))
                img = img.crop((0, rows[0], img.width, min(img.height, rows[1] + 1)))  # only where text sits
                for px in img.getdata():
                    L = lum("%02x%02x%02x" % px)
                    if L > peak: peak = L
            ratio = (lum("f7f1e3") + 0.05) / (peak + 0.05)
            ok(ratio >= 4.5, f"{vw}px ivory text vs the brightest pixel behind it, over the glows' full drift: {ratio:.1f}:1")
            p.reload(wait_until="networkidle"); p.wait_for_timeout(800)
            bar = p.get_by_test_id("announcement-bar")
        # Pause: button, keyboard, label, and the 44px touch target.
        btn = bar.get_by_role("button", name="Pause announcements")
        ok(btn.count() == 1, f"{vw}px pause button")
        bx = btn.bounding_box()
        ok(bx["width"] >= 44 and bx["height"] >= 24, f"{vw}px pause control {bx['width']:.0f}x{bx['height']:.0f}px")
        p.mouse.click(bx["x"] + 4, bx["y"] + bx["height"] / 2) if vw >= 1024 else p.touchscreen.tap(bx["x"] + 4, bx["y"] + bx["height"] / 2)
        p.wait_for_timeout(200)
        ok(bar.get_attribute("data-paused") == "true" and p.evaluate("getComputedStyle(document.querySelector('.ann-track')).animationPlayState") == "paused", f"{vw}px a tap near the pill's edge pauses")
        play = bar.get_by_role("button", name="Play announcements"); play.focus(); p.keyboard.press("Enter"); p.wait_for_timeout(200)
        ok(bar.get_attribute("data-paused") == "false" and p.evaluate("getComputedStyle(document.activeElement).outlineStyle") != "none", f"{vw}px Enter resumes; visible focus ring")
        p.keyboard.press("Tab"); p.wait_for_timeout(100)
        # Header still works: sticky at the top after scrolling, bar scrolled away, navigation intact.
        p.evaluate("scrollTo(0, 900)"); p.wait_for_timeout(400)
        hdr = p.locator("header.site-header").bounding_box()
        ok(bar.bounding_box()["y"] < -30 and -1 <= hdr["y"] <= 1, f"{vw}px after scrolling: bar gone, header pinned at the top")
        p.evaluate("scrollTo(0, 0)"); p.wait_for_timeout(300)
        if vw < 768:
            p.locator("header").get_by_role("button", name=re.compile("Menu", re.I)).click(); p.wait_for_timeout(300)
            link = p.locator("#mobile-menu a", has_text="FAQ")
            ok(link.is_visible(), f"{vw}px mobile menu opens below the bar")
            link.click()
        else:
            p.locator("header nav[aria-label=Main] a", has_text="FAQ").click()
        p.wait_for_timeout(1200)
        ok("faq" in p.url, f"{vw}px navigation works with the bar in place ({p.url.replace(B, '')})")
        if vw in (1440, 390):
            p.goto(B + "/delivery", wait_until="networkidle"); p.wait_for_timeout(1200)
            p.screenshot(path=f"tests/screenshots/announcement-{vw}.png", clip={"x": 0, "y": 0, "width": vw, "height": 130})
        ok(not errs, f"{vw}px no page errors {errs[:1]}")
        ctx.close()

    # Reduced motion: nothing moves; one message at a time, swapped on a timer, pausable.
    for vw, vh in ((1440, 900), (375, 812)):
        ctx = b.new_context(viewport={"width": vw, "height": vh}, reduced_motion="reduce"); ctx.add_init_script(INIT)
        p = ctx.new_page(); p.clock.install(); p.goto(B + "/", wait_until="networkidle")
        bar = p.get_by_test_id("announcement-bar")
        ok(not p.locator(".ann-marquee").is_visible() and p.locator(".ann-rotator").is_visible(), f"{vw}px reduced motion: glide replaced by a still message")
        running = p.evaluate("document.querySelector('.ann').getAnimations({subtree:true}).filter(a=>a.playState==='running' && a.effect.getComputedTiming().duration > 1).length")
        ok(running == 0, f"{vw}px reduced motion: no running animation in the bar ({running})")
        vis = lambda: [s.inner_text().strip() for s in p.locator(".ann-slide").all() if float(s.evaluate("e=>getComputedStyle(e).opacity")) > 0.5]
        first = vis(); p.clock.run_for(6100); p.wait_for_timeout(100); second = vis()
        ok(first == [MSGS[0]] and second == [MSGS[1]], f"{vw}px one message at a time, next after 6s: {first} → {second}")
        bar.get_by_role("button", name="Pause announcements").click(); p.clock.run_for(13000); p.wait_for_timeout(100)
        ok(vis() == [MSGS[1]], f"{vw}px paused: the message stays")
        for i in range(3):
            fits = p.evaluate(f"(()=>{{const s=document.querySelectorAll('.ann-slide .ann-text')[{i}], g=document.querySelector('.ann-rotator').getBoundingClientRect(), r=s.getBoundingClientRect(); return r.left>=g.left-0.5 && r.right<=g.right+0.5 && r.top>=g.top-0.5 && r.bottom<=g.bottom+0.5}})()")
            ok(fits, f"{vw}px reduced motion: message {i + 1} fits inside the bar")
        if vw == 375:
            bar.get_by_role("button", name="Play announcements").click(); p.clock.run_for(12100); p.wait_for_timeout(100)
            p.screenshot(path="tests/screenshots/announcement-375-reduced.png", clip={"x": 0, "y": 0, "width": 375, "height": 110})
        ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{vw}px reduced motion: no horizontal overflow")
        ctx.close()

    # Smoothness: frame rate while the bar animates (headless, software rendering).
    ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(INIT); p = ctx.new_page(); p.goto(B + "/", wait_until="networkidle")
    fps = p.evaluate("new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++; performance.now()-t0<2000?requestAnimationFrame(f):r(n/2)};requestAnimationFrame(f)})")
    ok(fps >= 50, f"steady frame rate while animating: {fps:.0f} fps")
    ctx.close(); b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
