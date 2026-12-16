/**
 * Hero banner artwork (owner, 16 Dec 2026 02:55): desktop v7 (1752 × 897), mobile v8 (1086 × 1448), as supplied.
 * The CTA is part of the artwork; one transparent link sits over it, using the
 * button box measured from the pixels (in % of the shown image).
 *
 * Facts printed in the artwork. Keep these in sync with the site config:
 * a mismatch is a launch blocker (see LAUNCH_CHECKLIST.md).
 */
const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

const D = { w: 1752, h: 897 };
const M = { w: 1086, h: 1448 };

const box = (x0: number, y0: number, x1: number, y1: number, w: number, h: number) => ({
  left: pct(x0, w),
  top: pct(y0, h),
  width: pct(x1 - x0, w),
  height: pct(y1 - y0, h),
});

export const heroBanner = {
  desktop: { src: "/images/hero/evermerry-hero-desktop-v7.png", width: D.w, height: D.h },
  mobile: { src: "/images/hero/evermerry-hero-mobile-v8.png", width: M.w, height: M.h },
  /**
   * Bottom of the EverMerry logo drawn in the artwork, as a fraction of the
   * banner height (measured from the pixels). While it is on screen the
   * header hides its own logo, so the brand mark never appears twice.
   */
  logoEnd: { mobile: 0.18, desktop: 0.23 },
  /** Viewports at or above this width (768px) get the desktop composition. */
  desktopFrom: "48rem",
  headline: "Get Your Christmas Tree Delivered in 24 Hours",
  // One <img> serves both banners, so the alt describes what they share; delivery terms are in the page text.
  alt: "EverMerry, Toronto, Canada. Get your Christmas tree delivered in 24 hours. Express delivery: order before 12:00 PM for delivery by 8:00 PM the same day, or after 12:00 PM for delivery by 12:00 PM the next day, in eligible Toronto and GTA areas. Standard delivery in 1–3 business days. Premium quality Christmas trees. Order your tree now.",
  // Both banners print: delivered in 24 hours; Express "24h same-day delivery"; Standard 1–3 business days.
  // Neither prints eligibility or the noon cutoff; the page text and alt text state them.
  hotspots: {
    // "Order Your Tree Now": measured from the artwork's pixels (16 Dec 2026).
    shop: {
      desktop: box(308, 708, 1121, 805, D.w, D.h),
      mobile: box(72, 1194, 800, 1327, M.w, M.h),
    },
  },
} as const;
