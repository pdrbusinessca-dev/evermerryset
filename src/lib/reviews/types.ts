/**
 * Third-party review import. Reviews are displayed ONLY when the source's
 * authorization is "granted" (written permission on file). Text, ratings and
 * dates are stored verbatim; nothing is edited, translated or invented.
 */
export type ImportedReview = {
  /** Stable id from the source if available, otherwise "<source>-<index>". */
  id: string;
  /** Exactly as published. The source's placeholder for unnamed customers is anonymized at render time. */
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  /** ISO date (YYYY-MM-DD) converted from the source's date, nothing else. */
  date: string;
  title: string | null;
  /** Verbatim. Paragraph breaks preserved with "\n". */
  body: string;
  /** Original language tag, e.g. "en", "fr". Text is never translated. */
  lang: string;
  country: string | null;
  /** Only populated when photo reuse is explicitly authorized. */
  photos: { src: string; width: number; height: number; alt: string }[];
};

export type ReviewSource = {
  id: string;
  platform: string;
  /**
   * "named": each card names the platform. "unnamed": the licence allows
   * presenting the reviews without naming the publisher; the cards then say only
   * that they come from another retailer's customers.
   */
  attribution?: "named" | "unnamed";
  /** Public page the reviews were originally published on (internal records only). */
  url?: string;
  productTitle?: string;
  sku?: string;
  /** The source's own placeholder names for unnamed customers, replaced by "Anonymous Customer". */
  anonymousLabels?: string[];
  authorization: {
    status: "pending" | "granted" | "refused";
    /** Who granted it, when, and the reference (email/contract) kept on file. */
    grantedBy: string | null;
    grantedOn: string | null;
    reference: string | null;
    photosAllowed: boolean;
    /** Owner/legal sign-off that showing these reviews is not misleading. */
    legalReviewDone: boolean;
    /** Show names exactly as the source publishes them (no "Anonymous Customer" substitution). */
    keepPublishedNames?: boolean;
  };
  /** Aggregate exactly as shown on the source page. */
  summary: { average: number; total: number; distribution: Record<1 | 2 | 3 | 4 | 5, number> } | null;
  reviews: ImportedReview[];
};

/**
 * A genuine EverMerry customer review: collected by EverMerry or imported from
 * a review platform it uses with permission (for example a Shopify review app).
 * Never written by hand, and never copied from another retailer.
 */
export type CustomerReview = {
  id: string;
  /** Display name as the customer chose it; null shows "Anonymous Customer". */
  author: string | null;
  rating: 1 | 2 | 3 | 4 | 5;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  title: string | null;
  body: string;
  /** Photos the customer submitted with the review. */
  photos: { src: string; width: number; height: number; alt: string }[];
  /** True only when the review platform itself verified the purchase. */
  verifiedPurchase?: boolean;
};

/** Average and count from real data only; null when there is none. */
export type RatingSummary = { average: number; count: number } | null;

export function summarize(reviews: CustomerReview[]): RatingSummary {
  if (!reviews.length) return null;
  const sum = reviews.reduce((s, r) => s + r.rating, 0);
  return { average: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
}
