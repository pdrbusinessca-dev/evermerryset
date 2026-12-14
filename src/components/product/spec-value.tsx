import type { Spec } from "@/lib/commerce/types";
import { publishable } from "@/lib/commerce/types";

/**
 * Renders a confirmed spec value. Unverified or missing figures are never
 * shown to customers (callers filter with `publishable`); this is the safety net.
 */
export function SpecValue({ spec }: { spec: Spec }) {
  if (!publishable(spec)) return null;
  return <>{spec.value}</>;
}
