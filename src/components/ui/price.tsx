import { formatPrice } from "@/lib/format";

const sizes = {
  md: "text-xl",
  lg: "text-3xl",
  display: "text-display leading-[0.9] tracking-tight",
} as const;

export function Price({
  cents,
  size = "md",
}: {
  cents: number;
  size?: keyof typeof sizes;
}) {
  return (
    <span className={`font-bold ${sizes[size]}`}>
      {formatPrice(cents)}
    </span>
  );
}
