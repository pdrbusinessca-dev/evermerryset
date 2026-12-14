import Image from "next/image";
import type { Product } from "@/lib/commerce/types";
import { deliveryServices } from "@/config/site";
import { minPrice } from "@/lib/commerce";
import { sizeName } from "@/lib/commerce/sizes";
import { formatPrice } from "@/lib/format";
import { ButtonLink } from "@/components/ui/button";

/**
 * "The Final Christmas Stock" (owner, 14 Dec 2026): the 2026 season's remaining trees.
 * No stock count is shown: none is verified. Prices come from the catalog (Shopify once connected).
 * The picture is an AI-generated illustration (no visible label, by the owner's decision, 14 Dec 2026):
 * never describe it as a photograph of EverMerry's storage location.
 */
const picture = {
  src: "/images/campaign/final-christmas-stock.png",
  width: 1448,
  height: 1086,
  alt: "Illustration of boxed 6 ft and 7 ft artificial Christmas trees stacked on pallets in a storage room, with one lit tree on display.",
};

export function FinalStock({ tree }: { tree: Product }) {
  const prices = tree.variants
    .filter((v) => v.availableForSale !== false)
    .map((v) => `${sizeName(v.title)} ${formatPrice(v.price.amountCents)}`);
  const from = formatPrice(minPrice(tree).amountCents);
  return (
    <section id="final-stock" aria-labelledby="final-stock-title" className="scroll-mt-20 bg-snow py-14 font-ui sm:py-20" data-testid="final-stock">
      <div className="mx-auto max-w-(--container-site) px-5 sm:px-8">
        <div className="grid overflow-hidden rounded-[1.75rem] border border-line/70 bg-surface shadow-[0_30px_60px_-40px_rgb(14_36_29/0.5)] lg:grid-cols-12">
          <figure className="relative lg:col-span-7">
            <Image
              src={picture.src}
              alt={picture.alt}
              width={picture.width}
              height={picture.height}
              sizes="(min-width: 1280px) 700px, (min-width: 1024px) 58vw, 100vw"
              quality={90}
              className="aspect-[4/3] size-full object-cover lg:aspect-auto lg:min-h-full"
              data-testid="final-stock-image"
            />
          </figure>

          <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-12 lg:col-span-5 lg:px-11">
            <p className="flex items-center gap-2.5 text-[0.875rem] font-medium text-pine/80">
              <span aria-hidden className="size-1.5 rotate-45 bg-candle" />
              2026 Christmas season
            </p>
            <h2
              id="final-stock-title"
              className="mt-3 font-display text-[2.25rem] leading-[1.04] tracking-[-0.015em] text-balance text-pine sm:text-[2.75rem] lg:text-[3.25rem]"
            >
              The last trees of the season.
            </h2>
            <p className="mt-4 max-w-[44ch] text-[1.0625rem] leading-relaxed text-ink">
              Christmas is almost here, and our remaining seasonal collection is still available. Find your perfect
              Christmas tree while stock lasts and bring the holiday spirit home before the season ends.
            </p>

            <p
              className="mt-6 border-l-2 border-candle bg-snow/80 py-3 pl-4 pr-3 text-[0.9375rem] font-semibold leading-snug text-pine"
              data-testid="final-stock-message"
            >
              Remaining seasonal stock, available while supplies last.
              {prices.length > 0 && <span className="mt-1 block text-[0.875rem] font-medium text-muted">{prices.join(" · ")}</span>}
            </p>

            <div className="mt-7">
              <ButtonLink href="/#offer" className="w-full sm:w-auto" data-testid="final-stock-cta">
                Shop the remaining stock
                <span className="sr-only">, from {from}</span>
              </ButtonLink>
            </div>

            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-muted" aria-label="Ordering reassurance">
              <li>Secure checkout</li>
              <li>Free standard delivery across {deliveryServices.freeStandardRegion}</li>
              <li>Seasonal availability</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
