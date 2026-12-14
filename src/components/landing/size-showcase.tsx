"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { selectSize, useSelectedSize } from "@/lib/selection";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/support/whatsapp-icon";

export type ShowcaseSize = {
  /** Size option value exactly as in the catalog / Shopify ("6 ft"). */
  value: string;
  name: string;
  priceCents: number;
  /** "47.2" × 47.2" × 72"" (W × D × H), without the axis note. */
  dimensions: string | null;
  available: boolean;
  /** A suggestion, never a fit guarantee. */
  suggestion: string;
};
export type ShowcasePhoto = { src: string; alt: string; label: string };

/**
 * Interactive half of the size comparison: the photo viewer and the two size
 * cards. A card selects the real Size option through the shared selection
 * (src/lib/selection.ts), so the purchase section's selector, price and Add to
 * cart follow it; "Choose Your Tree" then takes the customer to that selector.
 */
export function ShowcaseMedia({ photos }: { photos: ShowcasePhoto[] }) {
  const [i, setI] = useState(0);
  return (
    <div className="flex flex-col gap-3 lg:sticky lg:top-24">
      <div className="relative aspect-square overflow-hidden rounded-[1.5rem] lg:aspect-[4/5] bg-ivory shadow-[0_1px_2px_rgb(14_36_29/0.06),0_18px_40px_-24px_rgb(14_36_29/0.35)]">
        {photos.map((p, n) => (
          <Image
            key={p.src}
            src={p.src}
            alt={n === i ? p.alt : ""}
            aria-hidden={n !== i || undefined}
            fill
            sizes="(min-width: 1024px) 600px, (min-width: 640px) 80vw, 100vw"
            className={`object-cover transition-opacity duration-500 motion-reduce:transition-none ${n === i ? "opacity-100" : "opacity-0"}`}
          />
        ))}
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2.5" role="group" aria-label="Product photos">
          {photos.map((p, n) => (
            <button
              key={p.src}
              type="button"
              onClick={() => setI(n)}
              aria-pressed={n === i}
              aria-label={`Show photo: ${p.label}`}
              data-testid="showcase-thumb"
              className={`relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl transition-[box-shadow,opacity] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine sm:w-[4.5rem] ${
                n === i ? "shadow-[0_0_0_2px_var(--color-snow),0_0_0_3.5px_var(--color-pine)]" : "opacity-75 hover:opacity-100"
              }`}
            >
              <Image src={p.src} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const Check = () => (
  <svg viewBox="0 0 20 20" aria-hidden className="size-5">
    <circle cx="10" cy="10" r="9.25" className="fill-pine" />
    <path d="m6.2 10.3 2.5 2.5 5.1-5.4" fill="none" stroke="white" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function ShowcaseSizes({
  sizes,
  fallback,
  deliveryNote,
  whatsappHref,
  benefits,
}: {
  sizes: ShowcaseSize[];
  fallback: string;
  deliveryNote: string;
  whatsappHref: string;
  /** Rendered between the size cards and the call to action. */
  benefits?: React.ReactNode;
}) {
  const id = useId();
  const current = useSelectedSize(
    sizes.filter((s) => s.available).map((s) => s.value),
    fallback,
  );
  const chosen = sizes.find((s) => s.value === current) ?? sizes[0];

  function goToPurchase() {
    // The real selector in the purchase section; it already shows this size.
    const target = document.getElementById("size-select") ?? document.getElementById("offer");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    target.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
  }

  return (
    <div className="flex flex-col">
      <fieldset aria-labelledby={`${id}-legend`}>
        <legend id={`${id}-legend`} className="sr-only">
          Choose a size
        </legend>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {sizes.map((s) => {
            const active = s.value === current;
            return (
              <label
                key={s.value}
                data-testid="showcase-size"
                data-selected={active || undefined}
                className={`relative flex min-w-0 cursor-pointer flex-col rounded-[1.25rem] border bg-surface px-4 pb-4 pt-3.5 lg:pb-4 transition-[border-color,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pine has-disabled:cursor-not-allowed has-disabled:opacity-55 motion-reduce:transition-none sm:px-5 sm:pb-5 sm:pt-4 ${
                  active
                    ? "border-pine shadow-[0_0_0_1px_var(--color-pine),0_14px_30px_-22px_rgb(29_74_58/0.55)]"
                    : "border-line hover:border-mist"
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-size`}
                  value={s.value}
                  checked={active}
                  disabled={!s.available}
                  onChange={() => selectSize(s.value)}
                  className="sr-only"
                />
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[0.9375rem] font-semibold text-muted">{s.name}</span>
                  <span className={`transition-opacity duration-200 ${active ? "opacity-100" : "opacity-0"}`}>
                    <Check />
                  </span>
                </span>
                <span className="mt-1 text-[2.5rem] font-semibold leading-none tracking-[-0.035em] text-pine tabular-nums sm:text-[2.75rem]">{s.value}</span>
                <span className="mt-2.5 text-[1.1875rem] font-semibold leading-tight tracking-[-0.015em] text-ink tabular-nums">
                  {formatPrice(s.priceCents)} <span className="text-[0.8125rem] font-semibold tracking-[0.03em] text-muted">CAD</span>
                </span>
                {s.dimensions && (
                  <span className="mt-1 text-[0.9375rem] leading-snug text-muted tabular-nums max-[380px]:text-[0.875rem]">
                    {s.dimensions}
                    <span className="sr-only"> (width × depth × height)</span>
                  </span>
                )}
                <span className="mt-3 border-t border-line/70 pt-2.5 text-[0.9375rem] leading-snug text-ink">{s.available ? s.suggestion : "Currently sold out"}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {benefits}

      <div className="mt-7 flex flex-col gap-4 border-t border-line/70 pt-6 sm:flex-row sm:items-center sm:gap-6">
        <Button onClick={goToPurchase} className="min-h-[3.25rem] w-full shrink-0 px-8 text-[1.0625rem] font-bold sm:w-auto" data-testid="choose-tree">
          Choose Your Tree
        </Button>
        <div className="min-w-0 text-[0.9375rem] leading-snug">
          <p className="font-semibold text-ink" aria-live="polite" data-testid="showcase-choice">
            {chosen.name} {chosen.value}, {formatPrice(chosen.priceCents)} CAD
          </p>
          <p className="text-muted">{deliveryNote}</p>
        </div>
      </div>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex min-h-11 items-center gap-2 self-start text-[0.9375rem] font-semibold text-pine underline decoration-line underline-offset-4 hover:decoration-pine"
        data-testid="showcase-whatsapp"
      >
        <WhatsAppIcon className="size-[1.125rem]" />
        Not sure which size? Ask us on WhatsApp
        <span className="sr-only"> (opens WhatsApp)</span>
      </a>
    </div>
  );
}
