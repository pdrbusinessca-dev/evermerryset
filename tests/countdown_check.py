# Express cutoff countdown on the product section: Toronto time, whatever the device's time zone. Run against `next start -p 3100`.
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
from datetime import timedelta
T = lambda d, h, m=0, s=0: datetime(2026, 12, d, 0, m, s, tzinfo=timezone.utc) + timedelta(hours=h + 5)  # December: Toronto is UTC−5
CASES = [
    (T(15, 3), "before-noon", ["Great news: same-day delivery is open", "today by 8:00 PM", "Express Local Delivery ($12.00)", "Last Express delivery: December 22 by 8:00 PM."], "09:00:00"),
    (T(15, 11, 59, 30), "before-noon", ["today by 8:00 PM"], "00:00:30"),
    (T(15, 12), "after-noon", ["It's past 12:00 PM in Toronto", "tomorrow by 12:00 PM", "Last Express delivery: December 22 by 8:00 PM."], None),
    (T(21, 18), "after-noon", ["Tomorrow is the last Express day", "tomorrow by 12:00 PM"], None),
    (T(22, 8), "before-noon", ["Last day for Express delivery", "today by 8:00 PM"], "04:00:00"),
    (T(22, 13), "closing-today", ["Our last Express deliveries go out today by 8:00 PM."], None),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vw, vh in ((1440, 900), (390, 844)):
        for when, state, texts, clock in CASES:
            ctx = b.new_context(viewport={"width": vw, "height": vh}, timezone_id="Asia/Tokyo"); ctx.add_init_script(INIT)
            p = ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
            p.clock.install(time=when); p.goto(B + "/", wait_until="networkidle"); p.wait_for_timeout(300)
            c = p.get_by_test_id("express-countdown"); lab = f"{vw}px {when.isoformat()}"
            ok(c.count() == 1 and c.get_attribute("data-state") == state, f"{lab}: state {state}")
            t = c.inner_text() if c.count() else ""
            ok(all(x.lower() in t.lower() for x in texts), f"{lab}: wording (eyebrow is CSS-uppercased)")
            if clock:
                shown = "".join(c.get_by_test_id("countdown-clock").inner_text().split())
                ok(shown.startswith(clock[:2]) and clock[3:5] in shown, f"{lab}: clock {clock} ({shown})")
            ok(not errs and not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{lab}: no errors, no overflow")
            if state == "before-noon" and when.day == 15 and when.hour == 8:
                c.scroll_into_view_if_needed(); p.wait_for_timeout(150); c.screenshot(path=f"tests/screenshots/countdown-{vw}-morning.png")
            if state == "after-noon" and when.day == 15:
                c.scroll_into_view_if_needed(); p.wait_for_timeout(150); c.screenshot(path=f"tests/screenshots/countdown-{vw}-afternoon.png")
            ctx.close()
        ctx = b.new_context(viewport={"width": vw, "height": vh}); p = ctx.new_page(); p.clock.install(time=T(22, 20, 1)); p.goto(B + "/", wait_until="networkidle"); p.wait_for_timeout(300)
        ok(p.get_by_test_id("express-countdown").count() == 0, f"{vw}px after Dec 22 8:00 PM: no banner"); ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
