# Postal code checker: same-day by Toronto time, farther areas, unknown codes. Run against `next start -p 3100`.
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
SAME = "Great news! Same-day delivery may be available for your area when you order before 12 PM."
CUT = "subject to address eligibility and operational availability"
AFTER = "Orders placed after 12 PM are estimated to arrive within 2 calendar days."
FAR = "Estimated delivery: 1–3 calendar days after purchase."
# December: Toronto is UTC−5.
T = lambda h, m=0: datetime(2026, 12, 14, h + 5, m, tzinfo=timezone.utc)
CASES = [
    ("M5V 2T6", T(10), "same-day", True), ("M5V 2T6", T(11, 59), "same-day", True),
    ("M5V 2T6", T(12), "same-day-after-cutoff", False), ("M5V 2T6", T(16, 30), "same-day-after-cutoff", False),
    ("M1B 1A1", T(9), "same-day", True),
    ("L4C 1A1", T(10), "farther", None), ("L5B 1A1", T(15), "farther", None),
    ("V6B 1A1", T(10), "unlisted", None), ("M7A 1A1", T(10), "unlisted", None),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vw, vh, path in ((1440, 900, "/delivery"), (390, 844, "/"), (375, 812, "/delivery")):
        for code, when, state, before in CASES:
            # Device clock in Tokyo: the cutoff must still follow Toronto time.
            ctx = b.new_context(viewport={"width": vw, "height": vh}, timezone_id="Asia/Tokyo")
            ctx.add_init_script(INIT)
            p = ctx.new_page(); p.clock.install(time=when); p.goto(B + path, wait_until="networkidle")
            box = p.get_by_test_id("delivery-estimator").first
            box.locator("input").fill(code); box.get_by_role("button", name="Check Delivery").click(); p.wait_for_timeout(300)
            r = box.get_by_test_id("delivery-result"); t = r.inner_text(); st = r.locator("[data-state]").first.get_attribute("data-state")
            label = f"{vw}px {path} {code} at {when.astimezone().strftime('%H:%M')}Z"
            ok(st == state, f"{label}: state {st}")
            if state == "same-day":
                ok(t.startswith(SAME) and AFTER in t and CUT in t and "Free standard delivery." in t, f"{label}: same-day is the primary message")
            if state == "same-day-after-cutoff":
                ok(SAME not in t and AFTER in t and "Great news! We deliver to your area." in t, f"{label}: after 12 PM, the 2-day message")
            if state == "farther":
                ok(t.startswith("Great news! We deliver to your area.") and FAR in t and "same-day" not in t.lower() and "Same-day" not in t, f"{label}: farther area, 1–3 days, no same-day")
            if state == "unlisted":
                ok("contact us" in t and "Same-day" not in t and "calendar days" not in t, f"{label}: unknown code, contact us, no estimate")
            ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{label}: no overflow")
            if vw == 390 and code == "M5V 2T6" and when in (T(10), T(12)) or vw == 390 and code == "L4C 1A1":
                box.scroll_into_view_if_needed(); p.wait_for_timeout(200)
                box.screenshot(path=f"tests/screenshots/checker-{code.replace(' ','')}-{when.hour - 5}.png")
            ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
