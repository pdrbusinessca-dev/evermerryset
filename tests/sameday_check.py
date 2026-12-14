# Postal code checker: same-day by Toronto time, farther areas, unknown codes. Run against `next start -p 3100`.
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
# Approved policy (owner, 14 Dec 2026): Express Same-Day only for CONFIRMED Toronto postal codes (none confirmed yet,
# `deliveryServices.sameDay.eligibleFsas` is empty), so the checker must never promise same-day; Standard is 1–3 business days.
STD = "Standard Delivery: estimated 1–3 business days."
NOT_CONFIRMED = "Same-day eligibility for your address isn't confirmed online yet."
# December: Toronto is UTC−5.
T = lambda h, m=0: datetime(2026, 12, 14, h + 5, m, tzinfo=timezone.utc)
CASES = [
    # Toronto codes, before and after the 12:00 PM cutoff: same answer, no same-day promise.
    ("M5V 2T6", T(10), "farther"), ("M5V 2T6", T(11, 59), "farther"), ("M5V 2T6", T(12), "farther"), ("M5V 2T6", T(16, 30), "farther"),
    ("M1B 1A1", T(9), "farther"),
    # Areas outside Toronto are not confirmed: no estimate at all.
    ("L4C 1A1", T(10), "unlisted"), ("L5B 1A1", T(15), "unlisted"), ("V6B 1A1", T(10), "unlisted"), ("M7A 1A1", T(10), "unlisted"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vw, vh, path in ((1440, 900, "/delivery"), (390, 844, "/"), (375, 812, "/delivery")):
        for code, when, state in CASES:
            # Device clock in Tokyo: the cutoff must still follow Toronto time.
            ctx = b.new_context(viewport={"width": vw, "height": vh}, timezone_id="Asia/Tokyo")
            ctx.add_init_script(INIT)
            p = ctx.new_page(); p.clock.install(time=when); p.goto(B + path, wait_until="networkidle")
            box = p.get_by_test_id("delivery-estimator").first
            box.locator("input").fill(code); box.get_by_role("button", name="Check Delivery").click(); p.wait_for_timeout(300)
            r = box.get_by_test_id("delivery-result"); t = r.inner_text(); st = r.locator("[data-state]").first.get_attribute("data-state")
            label = f"{vw}px {path} {code} at {when.astimezone().strftime('%H:%M')}Z"
            ok(st == state, f"{label}: state {st}")
            ok(st not in ("same-day", "same-day-after-cutoff"), f"{label}: never a same-day result while no code is confirmed")
            if state == "farther":
                ok(t.startswith("Great news! We deliver to your area.") and STD in t and NOT_CONFIRMED in t and "Free standard delivery." in t
                   and "8:00 PM" not in t and "Express Same-Day:" not in t and "calendar days" not in t, f"{label}: Standard 1–3 business days, no same-day promise")
            if state == "unlisted":
                ok("contact us" in t and "Same-day" not in t and "1–3" not in t and "calendar days" not in t, f"{label}: unknown code, contact us, no estimate")
            ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{label}: no overflow")
            if vw == 390 and code in ("M5V 2T6", "L4C 1A1") and when == T(10):
                box.scroll_into_view_if_needed(); p.wait_for_timeout(200)
                box.screenshot(path=f"tests/screenshots/checker-{code.replace(' ','')}-{when.hour - 5}.png")
            ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
