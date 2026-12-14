import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import Link from "next/link";
import { deliveryServices, policy } from "@/config/site";
import { outside, toronto, afterCutoff, sameDayPromise, standardWindow } from "@/lib/delivery";

const sd = deliveryServices.sameDay;
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { DeliveryEstimator } from "@/components/product/delivery-estimator";
import { DeliveryEstimates } from "@/components/content/delivery-estimates";

const description = "FREE Standard Delivery across Toronto in 1–3 business days, plus Express Local Delivery ($12.00) every day through December 22, 2026.";
export const metadata: Metadata = { title: "Delivery", description, ...pageSeo("/delivery", "Delivery", description) };

export default function DeliveryPage() {
  return (
    <Container className="py-10 sm:py-16">
      <PageHeader title="Delivery" lede="FREE Standard Delivery across Toronto in 1–3 business days. Express Local Delivery for $12.00: order before 12:00 PM (Toronto time) for delivery by 8:00 PM the same day, or at or after 12:00 PM for delivery by 12:00 PM the following day. Every day, including Sundays, through December 22, 2026. All prices in CAD; taxes are calculated at checkout. Delivery options and costs are confirmed at checkout." />
      <div className="mt-10 max-w-3xl">
        <DeliveryEstimates />
      </div>
      <section aria-labelledby="express-title" className="mt-8 max-w-3xl rounded-[1.5rem] bg-pine px-5 py-5 text-snow shadow-[inset_0_0_0_1px_rgb(231_178_78/0.35)] sm:px-7" data-testid="express-note">
        <h2 id="express-title" className="text-lg font-semibold">
          Express Same-Day Delivery in {sd.region}
        </h2>
        <p className="mt-1.5 text-snow/90">
          {sameDayPromise}. {toronto?.sameDay && <>{afterCutoff()}.</>}
        </p>
        {outside && !outside.sameDay && (
          <p className="mt-1.5 text-snow/80">
            Same-day delivery is not offered outside {sd.region}: {outside.label.charAt(0).toLowerCase() + outside.label.slice(1)}, Standard Delivery takes {standardWindow}.
          </p>
        )}
      </section>
      <div className="mt-8 max-w-3xl">
        <DeliveryEstimator />
      </div>
      {/* Only confirmed operating details are listed; unconfirmed ones are left out, never shown as placeholders. */}
      <dl className="glass mt-8 grid max-w-3xl gap-x-8 rounded-[1.75rem] px-5 py-2 sm:grid-cols-2 sm:px-7" data-testid="shipping-details">
        {(
          [
            ["Processing time", policy.processingTime],
            ["Shipping fees", policy.shippingFees ? `${policy.shippingFees}.` : null],
            ["Delivery areas", policy.deliveryAreas ?? "Enter your postal code in the checker above to see whether we deliver to you and the estimated time."],
            ["Tracking", policy.tracking],
          ] as [string, string | null][]
        )
          .filter((row): row is [string, string] => Boolean(row[1]))
          .map(([t, d]) => (
            <div key={t} className="border-b border-line/70 py-4 last:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
              <dt className="font-semibold text-pine">{t}</dt>
              <dd className="mt-1 text-[0.9375rem]">{d}</dd>
            </div>
          ))}
      </dl>
      <p className="mt-8">
        Full details are in the{" "}
        <Link href="/policies/shipping" className="text-pine underline decoration-candle underline-offset-4">
          shipping policy
        </Link>
        .
      </p>
    </Container>
  );
}
