import Image from "next/image";
import type { ReactNode } from "react";
import { deliveryServices as svc, site } from "@/config/site";
import { productImages } from "@/config/product-images";
import { ButtonLink } from "@/components/ui/button";
import { DeliveryVanArt } from "@/components/ui/delivery-van";
import { PostalCodeCta } from "./postal-code-cta";

const toronto = site.delivery.find((d) => d.region === svc.freeStandardRegion);
const outside = site.delivery.find((d) => !d.sameDay);
const sd = svc.sameDay;

/* Line icons: forest green strokes, one champagne-gold accent each. */
const icon = "size-5 fill-none stroke-pine";
const Gift = () => (
  <svg viewBox="0 0 24 24" aria-hidden className={icon} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="9" width="17" height="11.5" rx="1.5" />
    <path d="M3.5 13h17M12 9v11.5" />
    <path d="M12 9c-1.8-3.8-5.6-4-5.6-1.6C6.4 9 9.6 9 12 9zm0 0c1.8-3.8 5.6-4 5.6-1.6 0 1.6-3.2 1.6-5.6 1.6z" className="stroke-candle" />
  </svg>
);
const Clock = () => (
  <svg viewBox="0 0 24 24" aria-hidden className={icon} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" className="stroke-candle" />
  </svg>
);
const Pin = () => (
  <svg viewBox="0 0 24 24" aria-hidden className={icon} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11z" />
    <circle cx="12" cy="10" r="2.2" className="stroke-candle" />
  </svg>
);

function Benefit({ glyph, title, children }: { glyph: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line/70 bg-surface shadow-[0_1px_2px_rgb(14_36_29/0.06)]">{glyph}</span>
      <div>
        <p className="font-semibold tracking-[-0.01em] text-pine">{title}</p>
        <p className="mt-0.5 text-[0.9375rem] leading-snug text-muted">{children}</p>
      </div>
    </li>
  );
}

/**
 * "Your Christmas Tree, Delivered Faster": the Christmas delivery campaign, placed right after
 * the purchase section. Every delivery fact comes from `site.delivery` and
 * `deliveryServices` (the same source as the postal code checker), and
 * same-day delivery is always stated with its cutoff and conditions.
 * The route under the photo is an illustration, not live tracking.
 */
export function ChristmasDelivery() {
  if (!toronto) return null;
  return (
    <section id="christmas-delivery" aria-labelledby="christmas-delivery-title" className="scroll-mt-20 bg-snow py-14 font-ui sm:py-20">
      <div className="mx-auto max-w-(--container-site) px-5 sm:px-8">
        <div className="grid items-center gap-10 md:grid-cols-12 lg:gap-14">
          <div className="md:col-span-7 lg:col-span-6">
            <h2
              id="christmas-delivery-title"
              className="text-[2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-balance text-pine sm:text-[2.5rem] lg:text-[3rem]"
            >
              Your Christmas Tree, Delivered Faster.
            </h2>
            <p className="mt-4 max-w-[46ch] text-[1.0625rem] leading-relaxed text-ink">
              Still looking for your Christmas tree? EverMerry makes it easy. Enjoy same-day delivery in eligible Toronto areas when you order before{" "}
              {sd.cutoffLabel}, with fast delivery to surrounding areas.
            </p>
            <p className="mt-4 flex items-start gap-2.5 font-medium text-pine">
              <span aria-hidden className="mt-[0.55rem] size-1.5 shrink-0 rotate-45 bg-candle" />
              Free standard delivery across Toronto.
            </p>

            <ul className="mt-7 grid gap-5" aria-label="Delivery benefits" data-testid="delivery-benefits">
              <Benefit glyph={<Gift />} title="Free standard delivery">
                Free delivery across Toronto.
              </Benefit>
              <Benefit glyph={<Clock />} title="Same-Day Delivery Available">
                Order before {sd.cutoffLabel} and your Christmas tree may arrive the same day, {sd.conditions}.
                {toronto.sameDay && <> Orders placed after {sd.cutoffLabel} are estimated to arrive within {toronto.withinDays} calendar days.</>}
              </Benefit>
              {outside && !outside.sameDay && (
                <Benefit glyph={<Pin />} title="Fast Delivery to Your Area">
                  Outside Toronto, enjoy convenient delivery within {outside.minDays}–{outside.maxDays} calendar days after purchase.
                </Benefit>
              )}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/#offer" data-testid="campaign-primary">
                Bring Christmas home
              </ButtonLink>
              <ButtonLink href="/delivery" variant="secondary" data-testid="campaign-secondary">
                Check delivery options
              </ButtonLink>
            </div>
          </div>

          {/* The emotional picture, with an illustrated delivery route (hidden on phones to keep the section short). */}
          <figure className="hidden md:col-span-5 md:block lg:col-span-6">
            <div className="relative overflow-hidden rounded-[1.75rem] shadow-[0_30px_60px_-36px_rgb(14_36_29/0.55)]">
              <Image
                src={productImages.heroBanner.src}
                alt={productImages.heroBanner.alt}
                width={productImages.heroBanner.width}
                height={productImages.heroBanner.height}
                sizes="(min-width: 1280px) 560px, (min-width: 768px) 40vw, 1px"
                quality={85}
                className="aspect-[4/5] w-full object-cover object-[50%_35%]"
              />
              <div className="glass absolute inset-x-3 bottom-3 rounded-[1.25rem] px-4 pb-3 pt-2.5 [--glass-light-fill:rgb(255_253_248/0.82)] lg:inset-x-4 lg:bottom-4">
                <div className="route" aria-hidden data-testid="delivery-route">
                  <span className="route-line" />
                  <span className="route-stop route-stop-start" />
                  <span className="route-stop route-stop-end" />
                  <span className="route-van">
                    <DeliveryVanArt width={42} height={26} />
                  </span>
                </div>
                <div aria-hidden className="mt-1.5 flex justify-between text-[0.75rem] font-medium text-muted">
                  <span>Packed with care</span>
                  <span>On the way</span>
                  <span>At your door</span>
                </div>
                <p className="sr-only">Illustration of an EverMerry delivery on its way. Not live tracking.</p>
              </div>
            </div>
            <figcaption className="mt-2.5 text-[0.8125rem] text-muted">Shown decorated. Ornaments, gifts and decor are not included.</figcaption>
          </figure>
        </div>

        {/* Same-day delivery: its own highlight, always with its cutoff and conditions. */}
        <div
          className="mt-10 grid gap-5 rounded-[1.75rem] bg-pine px-6 py-6 text-snow shadow-[inset_0_0_0_1px_rgb(231_178_78/0.35),0_24px_48px_-32px_rgb(14_36_29/0.7)] sm:px-8 sm:py-7 md:grid-cols-[1fr_auto] md:items-center md:gap-10"
          data-testid="express-highlight"
        >
          <div>
            <h3 className="flex items-center gap-2.5 text-[1.375rem] font-semibold tracking-[-0.02em]">
              <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-candle" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />
              </svg>
              Need it today?
            </h3>
            <p className="mt-2 max-w-[58ch] leading-relaxed text-snow/90">
              Same-day delivery may be available in {sd.region} when you order before {sd.cutoffLabel} (Toronto time).
            </p>
            <p className="mt-2 text-[0.9375rem] text-snow/80">
              Subject to address eligibility and operational availability.
              {toronto.sameDay && <> Orders placed after {sd.cutoffLabel} are estimated to arrive within {toronto.withinDays} calendar days.</>}
            </p>
          </div>
          <PostalCodeCta className="inline-flex min-h-12 items-center justify-center rounded-full bg-snow px-7 font-semibold text-pine shadow-[0_8px_20px_-10px_rgb(0_0_0/0.5)] transition-[background-color,transform] duration-200 hover:bg-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle">
            Check your postal code
          </PostalCodeCta>
        </div>
      </div>
    </section>
  );
}
