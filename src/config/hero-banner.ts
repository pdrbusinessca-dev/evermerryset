/**
 * Approved hero banner artwork (exact files, 10 Dec 2026, "v3"; originals in
 * assets/originals/, previous banners in assets/originals/retired-hero/).
 * The CTA is part of the artwork; one transparent link sits over it, using the
 * button box measured from the pixels (in % of the shown image).
 *
 * Facts printed in the artwork. Keep these in sync with the site config:
 * a mismatch is a launch blocker (see LAUNCH_CHECKLIST.md).
 */
const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

const D = { w: 1671, h: 941 };
const M = { w: 941, h: 1672 };

const box = (x0: number, y0: number, x1: number, y1: number, w: number, h: number) => ({
  left: pct(x0, w),
  top: pct(y0, h),
  width: pct(x1 - x0, w),
  height: pct(y1 - y0, h),
});

export const heroBanner = {
  desktop: { src: "/images/hero/evermerry-hero-desktop-v3.png", width: D.w, height: D.h },
  mobile: { src: "/images/hero/evermerry-hero-mobile-v3.png", width: M.w, height: M.h },
  /**
   * Bottom of the EverMerry logo drawn in the artwork, as a fraction of the
   * banner height (measured from the pixels). While it is on screen the
   * header hides its own logo, so the brand mark never appears twice.
   */
  logoEnd: { mobile: 0.105, desktop: 0.172 },
  /** Viewports at or above this width (768px) get the desktop composition. */
  desktopFrom: "48rem",
  headline: "Bring the Magic of Christmas Home",
  alt: "EverMerry Canada. Bring the Magic of Christmas Home. Premium Christmas trees, delivered fast across Toronto. A decorated, lit Christmas tree with wrapped gifts, and a hand holding a phone showing the Premium Christmas Tree in 6 ft and 7 ft. Order your Christmas tree today. Delivery: Toronto, 2–4 calendar days; further areas in Toronto, 2–6 calendar days.",
  // CONFLICT (10 Dec 2026): the official estimates are Inside Toronto 2–4 and Outside Toronto 2–6
  // (site.delivery). CONFLICT (13 Dec 2026): the artwork prints "Toronto 2–4" and "Further areas in Toronto 2–6", which no longer match the policy (Toronto same-day before 12 PM, otherwise 2 days; outside Toronto 1–3 days). It needs revised artwork.
  printed: {
    delivery: [
      { region: "Toronto", minDays: 2, maxDays: 4 },
      { region: "Further areas in Toronto", minDays: 2, maxDays: 6 },
    ],
  },
  hotspots: {
    // "Order Your Christmas Tree Today": measured from the artwork's pixels.
    shop: {
      desktop: box(496, 592, 1224, 669, D.w, D.h),
      mobile: box(47, 1224, 895, 1321, M.w, M.h),
    },
  },
} as const;
