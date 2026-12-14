import type { Spec } from "@/lib/commerce/types";

/**
 * Product information panel content for the Premium Christmas Tree.
 *
 * Sources and status:
 * - "confirmed": stated by the owner (sizes, dimensions, contents, Dec 2026 briefs).
 * - "unverified": printed in the supplier's 6 ft images only; shown with an
 *   "awaiting confirmation" marker until the owner confirms it.
 * - value null: not provided; shown as "To be confirmed".
 * Weight and wattage were supplied for the 6 ft listing; they are NOT carried
 * over to the 7 ft tree.
 */
type Size = "6 ft" | "7 ft";
const c = (label: string, value: string): Spec => ({ label, value, status: "confirmed" });
const tbc = (label: string): Spec => ({ label, value: null });

const BY_SIZE: Record<Size, { height: string; diameter: string; dimensions: string; weight: string | null; wattage: string | null }> = {
  "6 ft": { height: '72" (6 ft)', diameter: '47.2"', dimensions: '47.2" × 47.2" × 72" (W × D × H)', weight: "17 lbs", wattage: "6 watts" },
  "7 ft": { height: '84" (7 ft)', diameter: '53.1"', dimensions: '53.1" × 53.1" × 84" (W × D × H)', weight: null, wattage: null },
};

const sizeOf = (s: string): Size => (s === "7 ft" ? "7 ft" : "6 ft");

export type OverviewItem = { icon: "weight" | "shape" | "style" | "power"; spec: Spec };

export function overview(size: string): OverviewItem[] {
  const d = BY_SIZE[sizeOf(size)];
  return [
    { icon: "weight", spec: d.weight ? c("Item weight", d.weight) : tbc("Item weight") },
    { icon: "shape", spec: c("Item shape", "Full") },
    { icon: "style", spec: c("Style", "Modern") },
    { icon: "power", spec: d.wattage ? c("Wattage", d.wattage) : tbc("Wattage") },
  ];
}

export function weightsAndDimensions(size: string): Spec[] {
  const d = BY_SIZE[sizeOf(size)];
  return [
    c("Overall dimensions", d.dimensions),
    c("Height", d.height),
    c("Diameter (widest point)", d.diameter),
    d.weight ? c("Item weight", d.weight) : tbc("Item weight"),
  ];
}

export function electrical(size: string): Spec[] {
  const d = BY_SIZE[sizeOf(size)];
  return [d.wattage ? c("Wattage", d.wattage) : tbc("Wattage")];
}

/** Owner, Dec 2026. Pine cones and built-in lights for both sizes (13 Dec 2026); the count of 40 is confirmed for 6 ft only. */
export function includedFor(size: string): string[] {
  return sizeOf(size) === "6 ft"
    ? ["Artificial Christmas tree with built-in LED lights", "Stable tree stand", "40 decorative pine cones", "Instruction manual"]
    : ["Artificial Christmas tree with built-in LED lights", "Stable tree stand", "Decorative pine cones", "Instruction manual"];
}
