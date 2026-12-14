import type { ReactNode } from "react";

/**
 * Visible marker for information the business has not confirmed yet.
 * Rendering one of these on a public page means the page is not launch-ready.
 */
export function Missing({ label }: { label: string }) {
  return (
    <mark
      data-missing={label}
      className="rounded-sm border border-dashed border-holly bg-paper px-1.5 py-0.5 text-[0.9em] text-holly-dark"
    >
      To be confirmed: {label}
    </mark>
  );
}

/** Returns the confirmed value, or a <Missing> marker when null. */
export function fact(value: string | null, label: string): ReactNode {
  return value ?? <Missing label={label} />;
}
