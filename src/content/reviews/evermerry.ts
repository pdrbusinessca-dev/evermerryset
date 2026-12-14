import type { CustomerReview } from "@/lib/reviews/types";

/**
 * Genuine EverMerry customer reviews. Empty until real reviews are collected:
 * the rating and the reviews section show their empty states until then.
 * When a Shopify review app (e.g. Judge.me) is installed, its ratings arrive
 * through the product's standard `reviews.rating` / `reviews.rating_count`
 * metafields instead (see docs/SHOPIFY_SETUP.md).
 */
export const customerReviews: CustomerReview[] = [];
