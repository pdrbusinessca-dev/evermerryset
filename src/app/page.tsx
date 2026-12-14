import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import Link from "next/link";
import { deliveryServices, policy } from "@/config/site";
import { allEstimates, standardWindow } from "@/lib/delivery";
import { commerce, isCheckoutEnabled, minPrice } from "@/lib/commerce";
import { sizeName } from "@/lib/commerce/sizes";
import { formatPrice } from "@/lib/format";
import { FaqList } from "@/components/content/faq";
import { ChristmasDelivery } from "@/components/landing/christmas-delivery";
import { Hero } from "@/components/landing/hero";
import { TrustBar } from "@/components/landing/trust-bar";
import { Offer } from "@/components/landing/offer";
import { Arrival } from "@/components/landing/arrival";
import { Features } from "@/components/landing/features";
import { LocationSection } from "@/components/location/location-section";
import { ProductStructuredData } from "@/components/seo/structured-data";
import { customerReviews } from "@/content/reviews/evermerry";
import { summarize } from "@/lib/reviews/types";
import { licensedTreeReviews } from "@/content/reviews/licensed-6ft-tree";
import { collectReviews, summarizeDisplay } from "@/lib/reviews/display";
import { CustomerReviews } from "@/components/reviews/customer-reviews";
import { FinalCta } from "@/components/landing/final-cta";
import { FinalStock } from "@/components/landing/final-stock";

/**
 * Single-product sales page: the Premium Christmas Tree (tree and stand), with
 * optional accessories added as separate cart lines.
 * Order: hero banner → product and accessories → delivery → remaining-stock campaign → benefits → reviews →
 * delivery → FAQ → final call to action. Solid backgrounds only (#FAF9F5,
 * #F7F7F2, #FFFFFF); product photos live only in the gallery and product cards.
 */
export const metadata: Metadata = pageSeo("/");

export default async function SalesPage() {
  const products = await commerce.getProducts();
  const tree = products.find((p) => p.kind === "tree");
  const accessories = products.filter((p) => p.kind === "accessory" && p.availableForSale);
  if (!tree) throw new Error("The main product (kind: tree) is missing from the catalog.");
  const from = minPrice(tree).amountCents;
  const checkoutEnabled = isCheckoutEnabled();
  // Genuine data only: a review app's Shopify metafields, else EverMerry's own collected reviews.
  const rating = tree?.rating ?? summarize(customerReviews);
  // Reviews shown: EverMerry's own first, then licensed reviews from another retailer's customers
  // (licence allows independent-brand presentation; the section still discloses their origin).
  // A review photo is shown only once its file is actually in public/ (imported and verified by
  // tools/import-review-photos.py): never a broken image, never a stand-in picture.
  const shownReviews = collectReviews(customerReviews, [licensedTreeReviews]).map((r) => ({
    ...r,
    photos: r.photos.filter((ph) => existsSync(path.join(process.cwd(), "public", ph.src))),
  }));
  const shown = summarizeDisplay(shownReviews);
  // Under the title: rating and count of the reviews actually shown; nothing when there are none.
  const titleRating = rating ?? (shown ? { average: shown.average, count: shown.count } : null);
  // Third-party reviews always say so next to the rating; unnamed sources (licence: no publisher name) read "another retailer".
  const titleRatingSource = rating ? null : shownReviews.some((r) => r.source) ? (shownReviews.find((r) => r.source?.platform)?.source?.platform ?? "another retailer") : null;
  const { shopPay } = await commerce.getCheckoutOptions();
  // Price summary built from the catalog (Shopify once connected): never hard-coded.
  const priceSummary = tree.variants
    .map((v) => `${v.title === "Default" ? "Tree" : `${sizeName(v.title)} tree`}: ${formatPrice(v.price.amountCents)}`)
    .concat(accessories.length ? [`Optional accessories from ${formatPrice(Math.min(...accessories.map((a) => minPrice(a).amountCents)))} each`] : [])
    .join(". ");

  return (
    <>
      <Hero />
      <TrustBar shopPay={shopPay} />
      <Offer tree={tree} accessories={accessories} rating={titleRating} ratingSource={titleRatingSource} shopPay={shopPay} checkout={checkoutEnabled} />
      {/* Christmas delivery campaign: reassurance right after the purchase section. */}
      <ChristmasDelivery />
      {/* "The last trees of the season": the 2026 remaining-stock campaign. */}
      <FinalStock tree={tree} />
      {/* Location sits between the product information and the reviews. */}
      <LocationSection />
      {/* EverMerry's own reviews plus licensed reviews from another retailer's customers, origin disclosed. */}
      <CustomerReviews reviews={shownReviews} />
      <Features tree={tree} />
      <section aria-labelledby="clear-title" className="bg-snow pb-16 sm:pb-24">
        <div className="mx-auto max-w-(--container-site) px-5 sm:px-8">
          <h2 id="clear-title" className="sr-only">
            Clear pricing
          </h2>
          <dl className="grid gap-6 rounded-[1.75rem] border border-line/70 bg-surface p-6 sm:grid-cols-3 sm:p-8">
            {[
              { t: "Clear prices in CAD", d: `${priceSummary}.` },
              { t: "Nothing hidden", d: "Shipping charges and taxes are itemized at checkout before you pay." },
              { t: "Change your mind before paying", d: "Adjust quantities or remove items in your cart at any time before checkout." },
            ].map((x) => (
              <div key={x.t}>
                <dt className="font-semibold">{x.t}</dt>
                <dd className="mt-1 text-muted">{x.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Third-party reviews stay hidden unless authorized (see docs/REVIEWS_IMPORT.md). */}
      <Arrival
        steps={[
          {
            title: "Choose and check out",
            body: checkoutEnabled
              ? "Pick your tree size and any optional accessories, review your cart, then pay on Shopify's hosted checkout. We never see your card number."
              : "Pick your tree size and any optional accessories, then review your cart. Payment will be taken on Shopify's hosted checkout once online ordering opens.",
          },
          {
            title: "We prepare your order",
            body: policy.processingTime ? <>Processing time before dispatch: {policy.processingTime}.</> : <>Once your order is placed, we prepare it for delivery.</>,
          },
          {
            title: "Delivered to your door",
            body: (
              <>
                Standard delivery is free across {deliveryServices.freeStandardRegion}, in {standardWindow}.{" "}
                {allEstimates()} These are estimates, not guaranteed dates.{" "}
                <Link href="/policies/shipping" className="text-ink underline underline-offset-4">
                  Shipping policy
                </Link>
              </>
            ),
          },
        ]}
      />

      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16 border-t border-line/70 bg-snow py-16 sm:py-24">
        <div className="mx-auto grid max-w-(--container-site) gap-8 px-5 sm:px-8 md:grid-cols-12">
          <h2 id="faq-title" className="type-h2 md:col-span-4">
            Questions
          </h2>
          <div className="md:col-span-8">
            <FaqList />
          </div>
        </div>
      </section>

      <FinalCta fromCents={from} />

      {/* Structured data last: the hero must stay main's first child (header layout depends on it). */}

      {tree && <ProductStructuredData tree={tree} ownRating={rating} />}
    </>
  );
}
