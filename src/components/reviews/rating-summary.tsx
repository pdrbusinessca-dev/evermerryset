import type { RatingSummary } from "@/lib/reviews/types";

/**
 * Rating under the product title. Stars, average and count appear ONLY with
 * genuine review data; until then it is just a link to the reviews section.
 */
export function RatingLine({ summary, source = null }: { summary: RatingSummary; source?: string | null }) {
  const link = (
    <a href="#reviews" className="text-sm font-semibold text-pine underline decoration-candle decoration-1 underline-offset-4 hover:decoration-2">
      Read customer reviews
    </a>
  );
  if (!summary) {
    return (
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted" data-testid="rating-line" data-has-reviews="false">
        <span>No reviews yet</span>
        <span aria-hidden>·</span>
        {link}
      </p>
    );
  }
  // "4.9 ★ | 9 product reviews", with the platform still named when the
  // reviews were first published elsewhere (attribution kept per the authorization).
  const noun = summary.count === 1 ? "review" : "reviews";
  // Reviews first published elsewhere say so right here, not only in the reviews section.
  const reviewsLabel = source ? `${summary.count} ${noun} from ${source}'s customers` : `${summary.count} product ${noun}`;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" data-testid="rating-line" data-has-reviews="true">
      <span className="sr-only">Rated {summary.average.toFixed(1)} out of 5,</span>
      <span aria-hidden className="font-semibold tabular-nums text-pine">
        {summary.average.toFixed(1)} <span className="text-candle">★</span>
      </span>
      <span aria-hidden className="text-line">
        |
      </span>
      <span className="text-muted">
        {reviewsLabel}
      </span>
      {/* On phones the link wraps to its own line, so the separator would dangle. */}
      <span aria-hidden className="hidden text-muted sm:inline">
        ·
      </span>
      {link}
    </p>
  );
}
