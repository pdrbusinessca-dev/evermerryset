import Link from "next/link";
import type { ReactNode } from "react";
import { deliveryServices, policy } from "@/config/site";
import { allEstimates, toronto } from "@/lib/delivery";

/** FAQ answers built only from confirmed facts; unconfirmed facts are omitted (see docs/OWNER_DECISIONS.md). */
export const faqs: { q: string; a: ReactNode }[] = [
  {
    q: "How much does the Premium Christmas Tree cost?",
    a: (
      <>
        The price depends on the size: 6 ft or 7 ft. Optional accessories are priced separately and only added if you choose them. Every
        price is shown in CAD in the{" "}
        <Link href="/#offer" className="underline underline-offset-4">
          tree selector
        </Link>{" "}
        before you add to cart.
      </>
    ),
  },
  {
    q: "What comes with the tree?",
    a: (
      <>
        The artificial tree, its stand and an instruction manual. The Standard 6 ft tree also comes with 40 decorative pine cones. Decorations such as an ornament set, string lights and a star topper are{" "}
        <Link href="/#accessories" className="underline underline-offset-4">
          optional accessories
        </Link>{" "}
        that you can add separately.
      </>
    ),
  },
  {
    q: "How long does delivery take?",
    a: (
      <>
        {allEstimates()} These are estimates, not guaranteed dates.
        {policy.processingTime && <> Order processing time: {policy.processingTime}.</>}
      </>
    ),
  },
  {
    q: "Can I get my tree the same day?",
    a: (
      <>
        It may be, in {deliveryServices.sameDay.region}: order before {deliveryServices.sameDay.cutoffLabel} (Toronto time) and same-day delivery may be available,{" "}
        {deliveryServices.sameDay.conditions}. Orders placed after {deliveryServices.sameDay.cutoffLabel} are estimated to arrive within{" "}
        {toronto?.sameDay ? toronto.withinDays : 2} calendar days. Same-day delivery is not offered outside {deliveryServices.sameDay.region}. Check your postal
        code on the product page to see the delivery options for your area.
      </>
    ),
  },
  {
    q: "How much is shipping?",
    a: (
      <>
        {policy.shippingFees && <>{policy.shippingFees}. </>}Any shipping charges and taxes are shown in full at checkout before you pay.
      </>
    ),
  },
  {
    q: "Are taxes included in the price?",
    a: policy.taxesIncluded ? <>{policy.taxesIncluded}.</> : <>Applicable taxes are calculated and shown at checkout before you pay.</>,
  },
  {
    q: "How do I pay?",
    a: (
      <>
        Payment is taken on Shopify&apos;s hosted checkout. EverMerry never receives your card number. {policy.paymentMethods ? <>Accepted payment methods: {policy.paymentMethods}.</> : <>The payment options available to you are shown at checkout.</>}
      </>
    ),
  },
  {
    q: "Can I cancel or return my order?",
    a: (
      <>
        See the{" "}
        <Link href="/policies/cancellation" className="underline underline-offset-4">
          cancellation policy
        </Link>{" "}
        and the{" "}
        <Link href="/policies/returns" className="underline underline-offset-4">
          returns and refund policy
        </Link>
        . Your rights under Ontario consumer protection law always apply.
      </>
    ),
  },
  {
    q: "How do I contact EverMerry?",
    a: (
      <>
        Contact details are on the{" "}
        <Link href="/contact" className="underline underline-offset-4">
          contact page
        </Link>
        .
      </>
    ),
  },
];

export function FaqList({ items = faqs }: { items?: typeof faqs }) {
  return (
    <div className="glass divide-y divide-line/70 rounded-[1.75rem] px-5 sm:px-7">
      {items.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.05rem] font-semibold text-pine [&::-webkit-details-marker]:hidden">
            {f.q}
            <span
              aria-hidden
              className="relative flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-white/70 shadow-[inset_0_1px_0_white,0_2px_6px_-2px_rgb(14_36_29/0.18)] transition-colors duration-300 group-open:border-candle"
            >
              <span className="absolute h-px w-3 bg-pine" />
              <span className="absolute h-3 w-px bg-pine transition-transform duration-300 group-open:scale-y-0" />
            </span>
          </summary>
          <div className="max-w-[65ch] pb-5 text-ink/80">{f.a}</div>
        </details>
      ))}
    </div>
  );
}
