"use client";
import { useId } from "react";
import { specsFor, type Product } from "@/lib/commerce/types";
import { sizeName } from "@/lib/commerce/sizes";

/**
 * "Choose Your Size": the tree's Size option as two comparable glass cards.
 * Name and size lead; dimensions are secondary. Prices are deliberately not
 * repeated here: the single price below the cards follows the selection.
 */
export function SizeCards({ tree, value, onChange }: { tree: Product; value: string; onChange: (size: string) => void }) {
  const id = useId();
  const sizes = tree.options.find((o) => o.name === "Size")?.values ?? [];
  if (!sizes.length) return null;
  return (
    <fieldset id="size-select" aria-labelledby={`${id}-legend`} className="scroll-mt-28">
      <legend id={`${id}-legend`} className="mb-2.5 font-ui text-[1.0625rem] font-semibold leading-tight tracking-[-0.012em] text-pine">
        Choose Your Size
      </legend>
      {/* Compact cards sized to their content (about 180 × 70px), side by side on every width. */}
      <div className="flex gap-2.5">
        {sizes.map((size) => {
          const v = tree.variants.find((x) => x.selectedOptions.some((o) => o.name === "Size" && o.value === size));
          const available = !!v?.availableForSale;
          const active = size === value;
          const dims = v ? specsFor(tree, v).find((s) => s.label === "Dimensions")?.value : null;
          return (
            <label
              key={size}
              className={`glass-press flex min-h-[4.375rem] min-w-0 max-w-[11.25rem] flex-1 cursor-pointer flex-col justify-center gap-0.5 rounded-[1.1rem] px-3.5 py-2.5 transition-[background-color,border-color,box-shadow,color,transform] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-holly has-disabled:cursor-not-allowed has-disabled:opacity-50 motion-reduce:transition-none ${
                active ? "glass-pine" : "glass glass-hover text-ink"
              }`}
            >
              <input
                type="radio"
                name={`${id}-size`}
                value={size}
                checked={active}
                disabled={!available}
                onChange={() => onChange(size)}
                className="sr-only"
              />
              <span className="text-[0.9375rem] font-semibold leading-tight tracking-[-0.01em]">{sizeName(size)}</span>
              {dims && (
                <span className={`whitespace-nowrap text-[0.8125rem] font-normal leading-snug tabular-nums max-[389px]:text-[0.75rem] ${active ? "text-paper/80" : "text-muted"}`} data-testid={active ? "offer-dimensions" : undefined}>
                  {dims.replace(" (W × D × H)", "")}
                  <span className="sr-only"> (width × depth × height)</span>
                </span>
              )}
              {!available && <span className="text-xs">Sold out</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
