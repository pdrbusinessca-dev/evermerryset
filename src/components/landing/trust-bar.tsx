import type { ReactNode } from "react";
import { business } from "@/config/site";

/*
 * Four reassurances directly under the hero. Claims confirmed by the owner on
 * 13 Dec 2026: 3+ years in business and existing satisfied customers (no counts,
 * ratings or percentages are shown). Shop Pay is named only when the shop's
 * Shopify payment settings report it as enabled.
 */

/* Thin line icons: 28px, 1.25 stroke, forest green with one champagne-gold accent each. */
const svg = "size-7 fill-none stroke-pine";
const sw = { strokeWidth: 1.25, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const Truck = () => (
  <svg viewBox="0 0 28 28" aria-hidden className={svg} {...sw}>
    <path d="M2.5 8.5h13v11h-13z" />
    <path d="M15.5 12h5.2l3.8 4.2v3.3h-9" />
    <circle cx="7.5" cy="20.5" r="2.1" className="fill-snow" />
    <circle cx="20" cy="20.5" r="2.1" className="fill-snow" />
    <path d="M5.5 12.5h6" className="stroke-candle" />
  </svg>
);
const Shield = () => (
  <svg viewBox="0 0 28 28" aria-hidden className={svg} {...sw}>
    <path d="M14 3.5 5 7v6.4c0 5.4 3.8 9.4 9 11.1 5.2-1.7 9-5.7 9-11.1V7z" />
    <path d="m10 14 3 3 5.2-5.6" className="stroke-candle" />
  </svg>
);
const Calendar = () => (
  <svg viewBox="0 0 28 28" aria-hidden className={svg} {...sw}>
    <rect x="4" y="6" width="20" height="18" rx="2.5" />
    <path d="M4 11h20M9.5 3.5v5M18.5 3.5v5" />
    <path d="m14 13.8 1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" className="stroke-candle" />
  </svg>
);
const Star = () => (
  <svg viewBox="0 0 28 28" aria-hidden className={svg} {...sw}>
    <path d="m14 3.8 3.1 6.3 6.9 1-5 4.9 1.2 6.9L14 19.6l-6.2 3.3L9 16l-5-4.9 6.9-1z" />
    <path d="m14 11.2 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" className="stroke-candle" />
  </svg>
);

function Item({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="flex flex-col items-center px-3 text-center sm:px-5" data-testid="trust-item">
      {icon}
      <h2 className="mt-3.5 text-[1rem] font-semibold tracking-[-0.01em] text-pine sm:text-[1.0625rem]">{title}</h2>
      <p className="mt-1.5 max-w-[24ch] text-[0.875rem] leading-snug text-muted sm:text-[0.9375rem]">{children}</p>
    </li>
  );
}

export function TrustBar({ shopPay }: { shopPay: boolean }) {
  return (
    <section aria-label="Why shop with EverMerry" className="bg-snow font-ui" data-testid="trust-bar">
      <ul className="mx-auto grid max-w-(--container-site) grid-cols-2 gap-x-2 gap-y-9 px-5 pb-12 pt-8 sm:px-8 sm:pb-14 sm:pt-10 lg:grid-cols-4 lg:gap-x-0 lg:[&>li+li]:border-l lg:[&>li+li]:border-line/50">
        <Item icon={<Truck />} title="Fast & Secure Delivery">
          Carefully delivered to your doorstep.
        </Item>
        <Item icon={<Shield />} title="Secure Payments">
          {shopPay ? "Safe and secure checkout with Shop Pay." : "Safe and secure checkout, powered by Shopify."}
        </Item>
        {/* Verifiable facts only (owner, 14 Dec 2026): no unverified experience or customer-satisfaction claims. */}
        <Item icon={<Calendar />} title="Support You Can Reach">
          By phone and WhatsApp, {business.supportHours}.
        </Item>
        <Item icon={<Star />} title="Clear CAD Prices">
          Shipping and taxes are shown at checkout before you pay.
        </Item>
      </ul>
    </section>
  );
}
