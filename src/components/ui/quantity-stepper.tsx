"use client";
import { MAX_QTY } from "@/lib/cart";

export function QuantityStepper({
  value,
  onChange,
  label,
  min = 1,
  disabled = false,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min?: number;
  /** While a cart update is in flight. */
  disabled?: boolean;
}) {
  const btn =
    "glass-press flex size-11 items-center justify-center rounded-full text-xl font-semibold text-pine transition-[background-color,transform] duration-200 hover:bg-white/90 hover:shadow-[0_1px_0_rgb(255_255_255),0_2px_8px_-2px_rgb(14_36_29/0.2)] disabled:text-line disabled:hover:bg-transparent disabled:hover:shadow-none";
  return (
    <div role="group" aria-label={label} className="glass inline-flex items-center rounded-full p-0.5">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label="Decrease quantity">
        −
      </button>
      <output aria-live="polite" className="w-10 text-center font-semibold tabular-nums">
        {value}
      </output>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={disabled || value >= MAX_QTY} aria-label="Increase quantity">
        +
      </button>
    </div>
  );
}
