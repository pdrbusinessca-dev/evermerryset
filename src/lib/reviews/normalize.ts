import type { ImportedReview, ReviewSource } from "./types";

export const ANONYMOUS_LABEL = "Anonymous Customer";

/** A source's placeholder for an unnamed customer → "Anonymous Customer"; every other name is kept exactly. */
export function displayAuthor(author: string, anonymousLabels: string[] = []): string {
  const key = author.trim().toLowerCase();
  return anonymousLabels.some((l) => l.trim().toLowerCase() === key) ? ANONYMOUS_LABEL : author;
}

/** Whether the source may be shown at all. */
export function isDisplayable(source: ReviewSource): boolean {
  const a = source.authorization;
  return a.status === "granted" && a.legalReviewDone && source.reviews.length > 0;
}

/** Photos are dropped unless their reuse is explicitly authorized. */
export function reviewPhotos(source: ReviewSource, review: ImportedReview) {
  return source.authorization.photosAllowed ? review.photos : [];
}

/** Newest first, as on the source page. */
export function sortReviews(reviews: ImportedReview[]): ImportedReview[] {
  return [...reviews].sort((a, b) => b.date.localeCompare(a.date));
}
