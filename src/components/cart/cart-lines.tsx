"use client";
import Image from "next/image";
import { removeFromCart, setQuantity, useCart } from "@/lib/cart";
import { sizeName } from "@/lib/commerce/sizes";
import { formatPrice } from "@/lib/format";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { AccessoryIcon } from "@/components/product/accessory-icon";

/** @deprecated name kept for callers: the cart lines and Shopify's (or the local) subtotal. */
export function useCartItems() {
  const c = useCart();
  return { ...c, items: c.lines, subtotal: c.subtotalCents };
}

const sizeLabel = (variantTitle: string) => (variantTitle && variantTitle !== "Default" && variantTitle !== "Default Title" ? `Size: ${sizeName(variantTitle)}` : null);

export function CartLineItems({ compact = false }: { compact?: boolean }) {
  const { lines, pending } = useCart();
  return (
    <ul className="divide-y divide-line border-y border-line" aria-label="Items in your cart" aria-busy={pending || undefined}>
      {lines.map((l) => (
        <li key={l.key} data-line={l.kind ?? "item"} className={`grid gap-4 py-5 ${compact ? "grid-cols-[4.5rem_1fr]" : "grid-cols-[5.5rem_1fr] sm:grid-cols-[7rem_1fr]"}`}>
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-(--radius-control) bg-paper text-pine" aria-hidden>
            {l.image ? (
              <Image src={l.image.src} alt="" fill sizes="112px" className="object-contain" />
            ) : (
              l.kind === "accessory" && <AccessoryIcon handle={l.handle} className="size-3/5" />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap justify-between gap-x-4">
              <p className="font-semibold">{l.productTitle}</p>
              <p className="font-semibold tabular-nums" data-testid="line-total">{formatPrice(l.lineTotalCents)}</p>
            </div>
            {sizeLabel(l.variantTitle) && <p className="text-sm text-muted">{sizeLabel(l.variantTitle)}</p>}
            {l.dimensions && <p className="text-sm text-muted">{l.dimensions}</p>}
            {l.kind === "accessory" && <p className="text-sm text-muted">Optional accessory</p>}
            <p className="text-sm text-muted">{formatPrice(l.unitPriceCents)} each</p>
            <div className="flex flex-wrap items-center gap-2">
              <QuantityStepper value={l.quantity} onChange={(n) => void setQuantity(l.key, n)} label={`Quantity for ${l.productTitle}`} disabled={pending} />
              <button type="button" onClick={() => void removeFromCart(l.key)} disabled={pending} className="min-h-11 px-2 text-sm underline underline-offset-4 disabled:opacity-50">
                Remove<span className="sr-only"> {l.productTitle}</span>
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
