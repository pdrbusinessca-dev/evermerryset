import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReviewSource } from "@/lib/reviews/types";
import { CustomerReviews } from "@/components/reviews/customer-reviews";
import { collectReviews } from "@/lib/reviews/display";

export const metadata: Metadata = { title: "Reviews layout preview", robots: { index: false, follow: false } };

/**
 * Layout preview for the reviews section. Exists only in builds made with
 * REVIEWS_PREVIEW=1 (404 otherwise). Uses obviously labelled sample text: never real or invented reviews.
 */
const sample = (i: number, author: string, rating: 4 | 5, lines: number, photos = 0) => ({
  id: `preview-${i}`,
  author,
  rating,
  date: `2025-11-${String(20 - i).padStart(2, "0")}`,
  title: i % 2 ? null : `Layout preview title ${i}`,
  body: Array.from({ length: lines }, () => "Sample text for testing the layout only. This is not a customer review.").join(" "),
  lang: "en",
  country: "Canada",
  photos: Array.from({ length: photos }, (_, k) => ({ src: "/images/product/tree-top-detail.webp", width: 800, height: 800, alt: `Layout preview photo ${k + 1}` })),
});

const previewSource: ReviewSource = {
  id: "layout-preview",
  platform: "Example Store",
  url: "https://example.com/",
  productTitle: "Layout preview",
  sku: "preview",
  anonymousLabels: ["Example Customer"],
  authorization: { status: "granted", grantedBy: "Layout preview", grantedOn: null, reference: null, photosAllowed: true, legalReviewDone: true },
  summary: { average: 4.9, total: 9, distribution: { 5: 8, 4: 1, 3: 0, 2: 0, 1: 0 } },
  reviews: [
    sample(1, "Preview Name A", 5, 2),
    sample(2, "Example Customer", 5, 4, 2),
    sample(3, "Preview Name B", 5, 1),
    sample(4, "Example Customer", 4, 3),
    sample(5, "Preview Name C", 5, 6),
    sample(6, "Example Customer", 5, 2),
    sample(7, "Preview Name D", 5, 1),
    sample(8, "Preview Name E", 5, 3),
    sample(9, "Preview Name F", 5, 2),
  ],
};

export default function ReviewsPreviewPage() {
  if (process.env.REVIEWS_PREVIEW !== "1") notFound();
  return (
    <>
      <p role="note" className="bg-holly px-5 py-3 text-center text-sm font-semibold text-paper">
        Layout preview with sample text. Not real reviews. Not available in production builds.
      </p>
      <CustomerReviews reviews={collectReviews([], [previewSource])} />
    </>
  );
}
