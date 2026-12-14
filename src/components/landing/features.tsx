import type { ReactNode } from "react";
import { publishable, specsFor, type Product, type Spec } from "@/lib/commerce/types";
import { productImages } from "@/config/product-images";
import { deliveryServices, site, whatsapp, whatsappUrl } from "@/config/site";
import { standardWindow } from "@/lib/delivery";
import { ShowcaseMedia, ShowcaseSizes, type ShowcasePhoto, type ShowcaseSize } from "./size-showcase";

/*
 * "Find Your Perfect Christmas Tree": size comparison, the confirmed lighting and
 * detail figures, and a path back to the real purchase selector.
 * Every figure comes from the catalog (Shopify once connected). Lighting and
 * branch figures are confirmed for the 6 ft tree only and are labelled so; none
 * of them is assumed for the 7 ft tree.
 */

/** Text-free photos of the actual tree, strongest first. No infographics, no hero banner. */
const PHOTOS: ShowcasePhoto[] = [
  { ...pick("livingRoomWarmWhite"), label: "warm white lights in a living room" },
  { ...pick("livingRoomMulticolour"), label: "multicolour lights in a living room" },
  { ...pick("pineConeDetail"), label: "branch and pine cone close-up" },
  { ...pick("studioFront"), label: "front view" },
];
function pick(id: keyof typeof productImages) {
  const a = productImages[id];
  return { src: a.src, alt: a.alt };
}

/** Owner's suggested wording (13 Dec 2026): recommendations, not fit guarantees. */
const SUGGESTIONS: Record<string, string> = {
  "6 ft": "Perfect for everyday living spaces",
  "7 ft": "A statement piece for larger rooms",
};
const NAMES: Record<string, string> = { "6 ft": "Standard tree", "7 ft": "Large tree" };

/* Thin line icons, same drawing rules as the trust row: 26px, 1.25 stroke, pine with a champagne accent. */
const svg = "size-[1.625rem] shrink-0 fill-none stroke-pine";
const sw = { strokeWidth: 1.25, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const icons: Record<string, ReactNode> = {
  lights: (
    <svg viewBox="0 0 26 26" aria-hidden className={svg} {...sw}>
      <path d="M2.5 7.5c3.5 3 7 4.2 10.5 4.2s7-1.2 10.5-4.2" />
      <path d="M7 10.2v2.3M13 11.7V14M19 10.2v2.3" />
      <path d="M7 12.5c-1.2 1-1.3 2.9 0 3.6 1.3-.7 1.2-2.6 0-3.6zM13 14c-1.2 1-1.3 2.9 0 3.6 1.3-.7 1.2-2.6 0-3.6zM19 12.5c-1.2 1-1.3 2.9 0 3.6 1.3-.7 1.2-2.6 0-3.6z" className="stroke-candle" />
    </svg>
  ),
  colours: (
    <svg viewBox="0 0 26 26" aria-hidden className={svg} {...sw}>
      <circle cx="10" cy="13" r="6.5" />
      <circle cx="16" cy="13" r="6.5" className="stroke-candle" />
    </svg>
  ),
  modes: (
    <svg viewBox="0 0 26 26" aria-hidden className={svg} {...sw}>
      <path d="M4 7.5h18M4 13h18M4 18.5h18" />
      <circle cx="9" cy="7.5" r="2" className="fill-snow stroke-candle" />
      <circle cx="17" cy="13" r="2" className="fill-snow stroke-candle" />
      <circle cx="11" cy="18.5" r="2" className="fill-snow stroke-candle" />
    </svg>
  ),
  branches: (
    <svg viewBox="0 0 26 26" aria-hidden className={svg} {...sw}>
      <path d="M13 3v20M13 8l-4-3M13 8l4-3M13 13l-5.5-3.5M13 13l5.5-3.5M13 18l-6.5-4M13 18l6.5-4" />
      <ellipse cx="18.5" cy="20" rx="2" ry="2.6" className="stroke-candle" />
    </svg>
  ),
};

type Benefit = { key: string; title: string; body: string };

/** Benefits built only from confirmed spec values; a figure that is missing or unexpected is simply left out. */
function benefitsFrom(specs: Spec[]): Benefit[] {
  const get = (l: string) => specs.find((s) => s.label === l && publishable(s))?.value ?? null;
  const out: Benefit[] = [];
  const lights = get("Lights")?.match(/^([\d,]+) LED, pre-lit$/);
  if (lights) out.push({ key: "lights", title: `${lights[1]} pre-lit LED lights`, body: "Already on the branches, so there are no lights to string." });
  const colours = get("Light colours");
  if (colours === "Warm white and multicolour") out.push({ key: "colours", title: "Warm white and multicolour", body: "A soft warm glow or a colourful sparkle." });
  const modes = get("Light settings")?.match(/^(\d+) preset modes$/);
  if (modes) out.push({ key: "modes", title: `${modes[1]} lighting modes`, body: "Preset settings to change the mood." });
  const tips = get("Branch tips");
  const cones = get("Pine cones")?.match(/^(\d+) included$/);
  if (tips) out.push({ key: "branches", title: `${tips} branch tips`, body: cones ? `A full shape, with ${cones[1]} pine cones included.` : "A full, natural shape." });
  return out;
}

export function Features({ tree }: { tree: Product }) {
  const sizes: ShowcaseSize[] = tree.variants.map((v) => {
    const dims = specsFor(tree, v).find((s) => s.label === "Dimensions")?.value ?? null;
    return {
      value: v.title,
      name: NAMES[v.title] ?? "Tree",
      priceCents: v.price.amountCents,
      dimensions: dims ? dims.replace(" (W × D × H)", "") : null,
      available: tree.availableForSale && v.availableForSale,
      suggestion: SUGGESTIONS[v.title] ?? "",
    };
  });
  const fallback = (tree.variants.find((v) => v.availableForSale) ?? tree.variants[0]).title;

  // Lighting and detail figures: confirmed for the 6 ft tree only.
  const base = tree.variants.find((v) => v.title === "6 ft") ?? tree.variants[0];
  const benefits = benefitsFrom(specsFor(tree, base));
  const figuresNote = tree.variants.length > 1 ? `Lighting and branch figures are for the Standard ${base.title} tree.` : null;

  // Heights, for an honest "measure first" hint (from the confirmed dimensions).
  const heights = sizes.map((s) => s.dimensions?.match(/× ([\d.]+)"$/)?.[1]).filter(Boolean) as string[];
  const toronto = site.delivery.find((d) => d.region === deliveryServices.freeStandardRegion);
  const deliveryNote = toronto?.sameDay
    ? `FREE Standard Delivery across ${deliveryServices.freeStandardRegion} in ${standardWindow}. Express Local Delivery ($12.00) for eligible addresses, same day when ordered before ${deliveryServices.sameDay.cutoffLabel}.`
    : "Delivery options are shown at checkout.";

  return (
    <section aria-labelledby="features-title" data-testid="size-showcase" className="border-t border-line/70 bg-snow py-14 sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-(--container-site) gap-7 px-5 sm:px-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-7 xl:gap-x-20">
        {/* 1. Heading and promise (first on mobile, top right on desktop) */}
        <div className="lg:col-span-6 lg:col-start-7 lg:row-start-1">
          <p className="flex items-center gap-3 text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-muted sm:text-[0.8125rem] sm:tracking-[0.16em]">
            <span aria-hidden className="h-px w-5 shrink-0 bg-candle sm:w-7" />
            The perfect Christmas centerpiece
          </p>
          <h2 id="features-title" className="type-h2 mt-3 text-[clamp(2rem,1.6rem+1.4vw,2.75rem)]">
            Find Your Perfect Christmas Tree
          </h2>
          <p className="mt-3 max-w-[36rem] text-pretty text-[1.0625rem] leading-relaxed text-ink/85">
            Both sizes come with their stand and are delivered to your door. Compare the heights, choose the one that suits your room, and leave the
            rest to us.
          </p>
        </div>

        {/* 2. Photos of the actual tree (second on mobile, left column on desktop) */}
        <div className="lg:col-span-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <ShowcaseMedia photos={PHOTOS} />
        </div>

        {/* 3. Sizes, benefits and the path to purchase */}
        <div className="flex flex-col lg:col-span-6 lg:col-start-7 lg:row-start-2">
          <ShowcaseSizesWrapper sizes={sizes} fallback={fallback} deliveryNote={deliveryNote}>
            {heights.length > 1 && (
              <p className="mt-3 text-[0.9375rem] text-muted">
                Measure your ceiling first: the trees stand {heights.slice(0, -1).join('", ')}&quot; and {heights.at(-1)}&quot; tall before any topper.
              </p>
            )}
            {benefits.length > 0 && (
              <div className="mt-7 border-t border-line/70 pt-7">
                <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2" data-testid="showcase-benefits">
                  {benefits.map((b) => (
                    <li key={b.key} className="flex gap-3.5">
                      <span className="mt-0.5">{icons[b.key]}</span>
                      <span>
                        <span className="block text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] text-pine">{b.title}</span>
                        <span className="mt-0.5 block text-[0.9375rem] leading-snug text-muted">{b.body}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                {figuresNote && <p className="mt-4 text-sm text-muted">{figuresNote}</p>}
              </div>
            )}
          </ShowcaseSizesWrapper>
        </div>
      </div>
    </section>
  );
}

/** Size cards, then (server-rendered) benefits, then the call to action: the reading order on every width. */
function ShowcaseSizesWrapper({ sizes, fallback, deliveryNote, children }: { sizes: ShowcaseSize[]; fallback: string; deliveryNote: string; children: ReactNode }) {
  return <ShowcaseSizes sizes={sizes} fallback={fallback} deliveryNote={deliveryNote} whatsappHref={whatsappUrl(whatsapp.productQuestion)} benefits={children} />;
}
