# Christmas delivery campaign checks (run against `next start -p 3100`): python3 tests/campaign_check.py
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:3100/"; res=[]
def ok(c,m): res.append(("PASS " if c else "FAIL ")+m)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for vw,vh in ((1440,900),(1024,768),(768,1024),(390,844),(375,812)):
        ctx=b.new_context(viewport={"width":vw,"height":vh},has_touch=vw<768,is_mobile=vw<768)
        ctx.add_init_script("if (window === window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))")
        p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e)))
        p.goto(B,wait_until="networkidle")
        sec=p.locator("#christmas-delivery")
        order=p.evaluate("[...document.querySelectorAll('main > section')].map(s=>s.id||s.getAttribute('data-testid')||s.getAttribute('aria-labelledby')).slice(0,4)")
        ok(order[1]=="trust-bar" and order[2]=="offer" and order[3]=="christmas-delivery", f"{vw}px campaign sits right after the purchase section {order}")
        t=sec.inner_text()
        ok("Your Christmas Tree, Delivered Faster." in t and "FREE Standard Delivery across Toronto in 1–3 business days, with Express Local Delivery ($12.00) for eligible local orders, every day through December 22, 2026." in t and "Free delivery across Toronto in 1–3 business days." in t and "Express Same-Day Delivery" in t and "Fast Delivery to Your Area" in t and "Outside Toronto, Standard Delivery takes 1–3 business days." in t and "calendar days" not in t and "2–4" not in t and "2–6" not in t and "$12.00" in t, f"{vw}px headline, supporting copy and the three delivery benefits")
        ok("order before 12:00 PM (Toronto time) for delivery by 8:00 PM the same day" in t and "Eligible Toronto addresses only, subject to operational availability." in t and "Ordering at or after 12:00 PM (Toronto time)? Your Express delivery arrives by 12:00 PM the following day." in t and "within 2 calendar days" not in t and "guaranteed same-day" not in t.lower(), f"{vw}px same-day stated with its cutoff and conditions")
        fig=p.locator("#christmas-delivery figure")
        ok(fig.is_visible()==(vw>=768), f"{vw}px photo {'shown' if vw>=768 else 'hidden to keep the section short'}")
        h=sec.bounding_box()["height"]
        res.append(f"INFO {vw}px section height {h:.0f}px")
        ov=p.evaluate("document.documentElement.scrollWidth>innerWidth")
        ok(not ov and not errs, f"{vw}px no overflow, no errors {errs[:2]} ov={ov}")
        sec.scroll_into_view_if_needed(); p.wait_for_timeout(500)
        p.screenshot(path=f"tests/screenshots/campaign-{vw}.png", full_page=False, clip=None)
        sec.screenshot(path=f"tests/screenshots/campaign-sec-{vw}.png")
        # postal-code CTA: focuses the checker input in the purchase section
        cta=p.get_by_test_id("postal-code-cta")
        (cta.tap() if vw<768 else cta.click()); p.wait_for_timeout(900)
        foc=p.evaluate("document.activeElement && document.activeElement.id")
        inview=p.locator("#delivery-check").bounding_box()
        ok(foc=="delivery-check-input" and 0<=inview["y"]<vh, f"{vw}px 'Check your postal code' opens the checker and focuses the field")
        p.keyboard.type("M5V 2T6"); p.keyboard.press("Enter"); p.wait_for_timeout(300)
        r=p.get_by_test_id("delivery-result").inner_text()
        # No Toronto postal code is confirmed for same-day yet: Standard Delivery only, and no same-day promise.
        ok("Free standard delivery." in r and "Standard Delivery: estimated 1–3 business days." in r and "Same-day eligibility for your address isn't confirmed online yet." in r and "8:00 PM" not in r and "calendar days" not in r, f"{vw}px Toronto code: free standard delivery and same-day terms")
        # outside Toronto: no free, no express
        p.fill("#delivery-check-input","L4K 1A1"); p.locator("#delivery-check button[type=submit]").click(); p.wait_for_timeout(300)
        r2=p.get_by_test_id("delivery-result").inner_text()
        # Outside-Toronto zones are not confirmed: no estimate, no free or same-day claim, contact us.
        ok("Free" not in r2 and "same-day" not in r2.lower() and "1–3" not in r2 and "We can't confirm delivery to L4K 1A1 online yet." in r2 and "contact us" in r2, f"{vw}px outside Toronto: 1–3 days, no free or same-day claim")
        p.fill("#delivery-check-input","T2P 1J9"); p.locator("#delivery-check button[type=submit]").click(); p.wait_for_timeout(300)
        ok("contact us" in p.get_by_test_id("delivery-result").inner_text(), f"{vw}px unlisted area: asked to contact us")
        # primary/secondary CTAs
        p.goto(B,wait_until="networkidle"); p.get_by_test_id("campaign-primary").scroll_into_view_if_needed()
        p.get_by_test_id("campaign-primary").click(); p.wait_for_timeout(900)
        ok(p.url.endswith("#offer"), f"{vw}px 'Bring Christmas home' goes to the tree")
        p.goto(B,wait_until="networkidle"); p.get_by_test_id("campaign-secondary").click(); p.wait_for_url("**/delivery"); p.get_by_role("heading", level=1, name="Delivery").wait_for(); p.get_by_test_id("express-note").wait_for()
        dt=p.locator("main").inner_text(); dt_ok = "Express Same-Day Delivery in Toronto" in dt and "for delivery by 8:00 PM the same day" in dt and "Eligible local delivery areas only, subject to operational availability." in dt
        ok(dt_ok and "FREE Standard Delivery across Toronto in 1–3 business days." in dt and "Standard Delivery is free (CAD $0)." in dt and "calendar days" not in dt and "$12.00" in dt, f"{vw}px 'Check delivery options' opens the delivery page with the same terms")
        # delivery page CTA-less checker anchor works there too
        ok(p.locator("[data-testid=delivery-estimator]:visible").count()==1, f"{vw}px delivery page has the postal code checker")
        ctx.close()
    # reduced motion: van parked mid-route
    ctx=b.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce"); p=ctx.new_page(); p.goto(B,wait_until="networkidle")
    an=p.locator(".route-van").evaluate("e=>getComputedStyle(e).animationName")
    ok(an=="none", f"reduced motion: route van does not move ({an})")
    ctx.close()
    # motion: van actually moves along the route over time
    ctx=b.new_context(viewport={"width":1440,"height":900}); p=ctx.new_page(); p.goto(B,wait_until="networkidle")
    p.locator("#christmas-delivery figure").scroll_into_view_if_needed(); p.wait_for_timeout(2500)
    x1=p.locator(".route-van").bounding_box()["x"]; p.wait_for_timeout(2500); x2=p.locator(".route-van").bounding_box()["x"]
    rb=p.locator(".route").bounding_box(); vb=p.locator(".route-van").bounding_box()
    ok(x2>x1 and vb["x"]>=rb["x"]-1 and vb["x"]+vb["width"]<=rb["x"]+rb["width"]+1, f"van drives along the route and stays within it ({x1:.0f}→{x2:.0f})")
    ctx.close(); b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res),"failures")
