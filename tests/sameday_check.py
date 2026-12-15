# Postal code checker: same-day by Toronto time, farther areas, unknown codes. Run against `next start -p 3100`.
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
B = "http://127.0.0.1:3100"; res = []
def ok(c, m): res.append(("PASS " if c else "FAIL ") + m)
INIT = "if (window===window.top) localStorage.setItem('em_consent_v1', JSON.stringify({analytics:false,advertising:false,decidedAt:'test'}))"
# Approved policy (owner, 14 Dec 2026 22:17): every FSA in both Shopify Local Delivery zones (src/config/delivery-zones.ts)
# gets EXPRESS LOCAL DELIVERY ($12.00; before 12:00 PM Toronto time by 8:00 PM today, at or after by 12:00 PM the following
# day, every day through Dec 22, 2026) AND FREE STANDARD DELIVERY (1–3 business days). Codes outside coverage: contact us.
EXPRESS = ["Great news! We deliver to your area.", "EXPRESS LOCAL DELIVERY — $12.00", "Before 12:00 PM: Delivered by 8:00 PM today.",
           "At or after 12:00 PM: Delivered by 12:00 PM the following day.", "Available every day, including Sundays, through December 22, 2026.",
           "FREE STANDARD DELIVERY", "Estimated delivery: 1–3 business days."]
NOT_CONFIRMED = "isn't confirmed online yet"
# December: Toronto is UTC−5.
T = lambda h, m=0: datetime(2026, 12, 14, h + 5, m, tzinfo=timezone.utc)
CASES = [
    # Downtown, before and after the 12:00 PM cutoff; lowercase / no-space input is normalized.
    ("M5V 2T6", T(10), "same-day"), ("m5v2t6", T(11, 59), "same-day"), ("M5V 2T6", T(12), "same-day-after-cutoff"), ("M5V 2T6", T(16, 30), "same-day-after-cutoff"),
    ("M2N 6X7", T(9), "same-day"),               # North York
    ("M1B 1A1", T(13), "same-day-after-cutoff"),  # Scarborough
    ("m9c1a1", T(10), "same-day"),                # Etobicoke
    ("L5B 1A1", T(15), "same-day-after-cutoff"),  # Mississauga
    ("L6T 1A1", T(10), "same-day"),               # Brampton
    ("L4J 1A1", T(10), "same-day"), ("L4K 1A1", T(14), "same-day-after-cutoff"),  # Vaughan
    ("L6E 1A1", T(10), "same-day"), ("L3R 1A1", T(18), "same-day-after-cutoff"),  # Markham
    ("L4C 1A1", T(10), "same-day"),               # Richmond Hill
    # Outside coverage: no estimate.
    ("K1A 0A9", T(10), "unlisted"), ("V6B 1A1", T(10), "unlisted"), ("L4A 1A1", T(10), "unlisted"),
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
            if state.startswith("same-day"):
                ok(all(x in t for x in EXPRESS) and NOT_CONFIRMED not in t and "calendar days" not in t, f"{label}: Express $12.00 and FREE Standard, both deadlines")
            if state == "unlisted":
                ok("contact us" in t and "Same-day" not in t and "$12" not in t and "1–3" not in t and "calendar days" not in t, f"{label}: unknown code, contact us, no estimate")
            ok(not p.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{label}: no overflow")
            if vw == 390 and code in ("M5V 2T6", "K1A 0A9") and when == T(10):
                box.scroll_into_view_if_needed(); p.wait_for_timeout(200)
                box.screenshot(path=f"tests/screenshots/checker-{code.replace(' ','')}-{when.hour - 5}.png")
            ctx.close()
    b.close()
print("\n".join(res)); print(sum(r.startswith("FAIL") for r in res), "failures")
