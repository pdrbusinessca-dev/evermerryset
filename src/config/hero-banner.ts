/**
 * Hero banner artwork (owner, 16 Dec 2026 02:05): desktop v6 (1840 × 855), mobile v7 (1086 × 1448), as supplied.
 * The CTA is part of the artwork; one transparent link sits over it, using the
 * button box measured from the pixels (in % of the shown image).
 *
 * Facts printed in the artwork. Keep these in sync with the site config:
 * a mismatch is a launch blocker (see LAUNCH_CHECKLIST.md).
 */
const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

const D = { w: 1840, h: 855 };
const M = { w: 1086, h: 1448 };

const box = (x0: number, y0: number, x1: number, y1: number, w: number, h: number) => ({
  left: pct(x0, w),
  top: pct(y0, h),
  width: pct(x1 - x0, w),
  height: pct(y1 - y0, h),
});

export const heroBanner = {
  desktop: { src: "/images/hero/evermerry-hero-desktop-v6.png", width: D.w, height: D.h },
  mobile: { src: "/images/hero/evermerry-hero-mobile-v7.png", width: M.w, height: M.h },
  /**
   * Bottom of the EverMerry logo drawn in the artwork, as a fraction of the
   * banner height (measured from the pixels). While it is on screen the
   * header hides its own logo, so the brand mark never appears twice.
   */
  logoEnd: { mobile: 0.18, desktop: 0.24 },
  /** Viewports at or above this width (768px) get the desktop composition. */
  desktopFrom: "48rem",
  headline: "Get Your Christmas Tree Delivered in the Next 24 Hours",
  // One <img> serves both banners, so the alt describes what they share; delivery terms are in the page text.
  alt: "EverMerry, Toronto, Canada. Get your Christmas tree delivered in the next 24 hours. Express delivery available: order before 12:00 PM for delivery by 8:00 PM the same day, or after 12:00 PM for delivery by 12:00 PM the next day, in eligible Toronto and GTA areas. Premium quality trees. Order your tree now.",
  // Both banners print: delivered in the next 24 hours; Express delivery available; Standard "2–4 days in Toronto"
  // (the site and checkout say 1–3 business days). Neither prints eligibility; the page text and alt text state it.
  hotspots: {
    // "Order Your Tree Now": measured from the artwork's pixels (16 Dec 2026).
    shop: {
      desktop: box(337, 714, 1157, 811, D.w, D.h),
      mobile: box(70, 1195, 802, 1333, M.w, M.h),
    },
  },
} as const;
