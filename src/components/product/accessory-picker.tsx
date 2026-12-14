"use client";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { Product } from "@/lib/commerce/types";
import { formatPrice } from "@/lib/format";
import { AccessoryIcon } from "./accessory-icon";

/**
 * Optional accessories as compact rows: thumbnail, name, one-line
 * description, price and a small Add control. Each row is a real checkbox
 * (the whole row is the tap target). An accessory already in the cart can't
 * be selected again, so it is never added twice by accident.
 */
export function AccessoryPicker({
  accessories,
  selected,
  onToggle,
  inCart,
}: {
  accessories: Product[];
  selected: string[];
  onToggle: (handle: string) => void;
  inCart: (variantId: string) => boolean;
}) {
  const [announce, setAnnounce] = useState("");

  return (
    <section id="accessories" aria-labelledby="accessories-title" className="scroll-mt-24">
      <h3 id="accessories-title" className="font-ui text-[1.0625rem] font-semibold leading-tight tracking-[-0.012em] text-pine">
        Make It Extra Special
      </h3>
      <p className="mt-1 text-sm text-muted">Add optional finishing touches to your Christmas tree.</p>
      {/* Floating glass group: CSS-only breathing motion (see .float-item in globals.css). */}
      <ul className="mt-3 grid auto-rows-fr gap-2.5" aria-label="Optional accessories">
        {accessories.map((a, i) => {
          const v = a.variants[0];
          const on = selected.includes(a.handle);
          const owned = inCart(v.id);
          const usable = a.availableForSale && v.availableForSale && !owned;
          const img = a.images[0];
          return (
            <li key={a.handle} className="float-item" style={{ "--i": i } as CSSProperties}>
              <label
                data-accessory={a.handle}
                // Internal only: supplier confirmation still pending (see LAUNCH_CHECKLIST.md). Not shown to customers.
                data-pending-confirmation={a.pendingConfirmation ? "" : undefined}
                className={`glass acc-bubble group relative grid h-full min-h-[5.25rem] cursor-pointer grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-2.5 pr-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-holly has-disabled:cursor-default ${
                  on
                    ? "border-pine/45! [--glass-light-fill:rgb(255_255_255/0.86)] shadow-[inset_0_1px_0_white,0_0_0_3px_rgb(231_178_78/0.18),0_12px_26px_-14px_rgb(14_36_29/0.45)]!"
                    : "glass-hover"
                }`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  disabled={!usable}
                  onChange={() => {
                    onToggle(a.handle);
                    setAnnounce(on ? `${a.title} removed from your selection.` : `${a.title} added to your selection.`);
                  }}
                  className="sr-only"
                  aria-describedby={`acc-${a.handle}-desc`}
                />
                {on && <span aria-hidden className="absolute inset-y-3 -left-px w-[3px] rounded-r bg-candle" />}
                <span aria-hidden className="relative block size-14 overflow-hidden rounded-xl bg-ivory shadow-[0_1px_3px_rgb(14_36_29/0.12)]">
                  {img ? (
                    <Image src={img.src} alt="" fill sizes="56px" className="object-cover" />
                  ) : (
                    <AccessoryIcon handle={a.handle} className="absolute inset-0 m-auto size-9 text-pine" />
                  )}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-[0.9375rem] font-semibold leading-snug tracking-[-0.01em] text-pine">{a.title}</span>
                  <span id={`acc-${a.handle}-desc`} title={a.description ?? undefined} className="truncate text-[0.875rem] font-normal leading-snug text-muted">
                    {a.description}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1.5">
                  <span className="text-[0.9375rem] font-medium tabular-nums text-ink">{formatPrice(v.price.amountCents)}</span>
                  <span
                    aria-hidden
                    data-control
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-transform duration-200 group-active:scale-95 ${
                      owned ? "border border-line text-muted" : on ? "glass-pine" : "glass text-pine [--glass-light-fill:rgb(255_255_255/0.9)]"
                    }`}
                  >
                    <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      {on || owned ? <path d="M3.5 8.5l3 3 6-7" /> : <path d="M8 3.5v9M3.5 8h9" />}
                    </svg>
                    {owned ? "In cart" : on ? "Added" : "Add"}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" aria-live="polite" data-testid="accessory-announcer">
        {announce}
      </p>
    </section>
  );
}
