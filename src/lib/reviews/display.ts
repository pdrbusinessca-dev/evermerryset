import type { CustomerReview, ReviewSource } from "./types";
import { displayAuthor, isDisplayable, reviewPhotos, sortReviews } from "./normalize";

/** One review as the section shows it, whatever its origin. */
export type DisplayReview = {
  id: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  date: string;
  title: string | null;
  body: string;
  lang: string;
  verifiedPurchase: boolean;
  /** Customer photos attached to this review (only where their use is authorized). */
  photos: { src: string; width: number; height: number; alt: string }[];
  /**
   * Set for reviews first published elsewhere: the platform's public name only,
   * shown on the card. The supplier's product URL, item number and listing
   * title stay server-side and are never sent to the browser.
   */
  source: { platform: string | null } | null;
};

/**
 * EverMerry's own reviews first, then any third-party source that is
 * authorized (written permission on file and legal review done). Text, rating,
 * date and name are passed through unchanged; only the source's own
 * "anonymous" label becomes "Anonymous Customer".
 */
export function collectReviews(own: CustomerReview[], imported: ReviewSource[]): DisplayReview[] {
  const mine: DisplayReview[] = own.map((r) => ({
    id: r.id,
    author: r.author ?? "Anonymous Customer",
    rating: r.rating,
    date: r.date,
    title: r.title,
    body: r.body,
    lang: "en",
    verifiedPurchase: r.verifiedPurchase === true,
    photos: r.photos ?? [],
    source: null,
  }));
  const theirs = imported.filter(isDisplayable).flatMap((s, si) =>
    sortReviews(s.reviews).map((r, ri) => ({
      id: `ext-${si}-${ri}`, // neutral key: no supplier identifiers in the page
      author: s.authorization.keepPublishedNames ? r.author : displayAuthor(r.author, s.anonymousLabels),
      rating: r.rating,
      date: r.date,
      title: r.title,
      body: r.body,
      lang: r.lang,
      verifiedPurchase: false, // never claimed for imported reviews
      photos: reviewPhotos(s, r),
      source: { platform: s.attribution === "unnamed" ? null : s.platform },
    })),
  );
  // Exact duplicates (same author, date, rating and text) are dropped.
  const seen = new Set<string>();
  return [...mine, ...theirs].filter((r) => {
    const key = [r.author, r.date, r.rating, r.body.trim()].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Average, count and distribution from the reviews actually shown. */
export function summarizeDisplay(reviews: DisplayReview[]) {
  if (!reviews.length) return null;
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<1 | 2 | 3 | 4 | 5, number>;
  for (const r of reviews) distribution[r.rating]++;
  const average = Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10;
  return { average, count: reviews.length, distribution };
}
