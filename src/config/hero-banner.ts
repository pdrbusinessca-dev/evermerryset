/**
 * Hero banner artwork (owner, 14 Dec 2026 01:53): desktop v5 (1672 × 941), mobile v6 (1086 × 1448), as supplied.
 * The CTA is part of the artwork; one transparent link sits over it, using the
 * button box measured from the pixels (in % of the shown image).
 *
 * Facts printed in the artwork. Keep these in sync with the site config:
 * a mismatch is a launch blocker (see LAUNCH_CHECKLIST.md).
 */
const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

const D = { w: 1672, h: 941 };
const M = { w: 1086, h: 1448 };

const box = (x0: number, y0: number, x1: number, y1: number, w: number, h: number) => ({
  left: pct(x0, w),
  top: pct(y0, h),
  width: pct(x1 - x0, w),
  height: pct(y1 - y0, h),
});

export const heroBanner = {
  desktop: { src: "/images/hero/evermerry-hero-desktop-v5.png", width: D.w, height: D.h },
  mobile: { src: "/images/hero/evermerry-hero-mobile-v6.png", width: M.w, height: M.h },
  /**
   * Bottom of the EverMerry logo drawn in the artwork, as a fraction of the
   * banner height (measured from the pixels). While it is on screen the
   * header hides its own logo, so the brand mark never appears twice.
   */
  logoEnd: { mobile: 0.15, desktop: 0.19 },
  /** Viewports at or above this width (768px) get the desktop composition. */
  desktopFrom: "48rem",
  headline: "Bring the Magic of Christmas Home",
  // One <img> serves both banners, so the alt describes what they share; delivery terms are in the page text.
  alt: "EverMerry Canada. Bring the Magic of Christmas Home. Premium Christmas trees, delivered fast across Toronto. Same-day delivery for eligible Toronto addresses: order before 12:00 PM for delivery by 8:00 PM, subject to availability. Standard delivery in 1–3 business days. Order your Christmas tree today.",
  // Both banners print: same-day when ordered before 12:00 PM, delivered by 8:00 PM; standard 1–3 business days.
  // Neither prints the eligibility conditions: the page text and the alt text state them.
  hotspots: {
    // "Order Your Christmas Tree Today": measured from the artwork's pixels.
    shop: {
      desktop: box(502, 723, 1215, 813, D.w, D.h),
      mobile: box(248, 1073, 832, 1205, M.w, M.h),
    },
  },
} as const;
