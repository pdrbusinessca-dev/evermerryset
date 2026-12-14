"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { addToCart, useCartLines } from "@/lib/cart";
import { metaContents, trackMeta } from "@/lib/analytics/meta-client";
import { metaContentId } from "@/lib/analytics/meta";
import { formatPrice } from "@/lib/format";
import { useCatalog } from "@/components/providers/catalog-provider";
import { AccessoryIcon } from "@/components/product/accessory-icon";

type Note = { tone: "ok" | "error"; text: string; variantId: string };

/**
 * "Complete Your Christmas Look": the real accessory products (catalog, or
 * Shopify once connected) that are not in the cart yet, each added with one
 * click as its own line. Shown only beside a cart that holds a tree, and
 * never in place of the checkout button. An accessory already in the cart is
 * not offered again; one add runs at a time, so a double click adds it once.
 * After an add, a visible confirmation takes focus (the button it came from is gone).
 */
export function CartUpsell({ compact = false }: { compact?: boolean }) {
  const lines = useCartLines();
  const { products } = useCatalog();
  const [rawNote, setNote] = useState<Note | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const inFlight = useRef(false);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const hasTree = products.some((p) => p.kind === "tree" && p.variants.some((v) => lines.some((l) => l.variantId === v.id)));
  const offers = products.filter(
    (p) => p.kind === "accessory" && p.availableForSale && p.variants[0]?.availableForSale && !lines.some((l) => l.variantId === p.variants[0].id),
  );
  const titleId = compact ? "upsell-title-drawer" : "upsell-title";
  // An "added" confirmation is only true while that item is still in the cart.
  const note = rawNote && (rawNote.tone === "error" || lines.some((l) => l.variantId === rawNote.variantId)) ? rawNote : null;

  async function add(id: string, title: string, cents: number, productId: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(id);
    setNote(null);
    const r = await addToCart([{ variantId: id, quantity: 1 }]);
    inFlight.current = false;
    setBusy(null);
    if (!r.ok) {
      setNote({ tone: "error", text: r.message ?? `${title} couldn't be added. Please try again.`, variantId: id });
      return;
    }
    trackMeta("AddToCart", {
      value: cents / 100,
      contentIds: [metaContentId(id)],
      contentName: title,
      contents: metaContents([{ variantId: id, quantity: 1, priceCents: cents }]),
      productIds: [metaContentId(productId)],
      numItems: 1,
    });
    setNote({ tone: "ok", text: `${title} added to your cart.`, variantId: id });
    requestAnimationFrame(() => noteRef.current?.focus());
  }

  if (!hasTree) return null;

  const confirmation = (
    <p
      ref={noteRef}
      tabIndex={-1}
      role={note?.tone === "error" ? "alert" : "status"}
      className={
        note
          ? `mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-[0.9375rem] font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
              note.tone === "ok" ? "bg-pine/[0.07] text-pine" : "bg-holly-dark/[0.07] text-holly-dark"
            }`
          : "sr-only"
      }
      data-testid="upsell-note"
    >
      {note?.tone === "ok" && (
        <svg aria-hidden viewBox="0 0 24 24" className="size-4.5 shrink-0 fill-none stroke-current" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      )}
      {note?.text}
    </p>
  );

  // Everything offered is already in the cart: keep only the last confirmation.
  if (offers.length === 0) return note ? <div className={compact ? "-mt-3" : "-mt-4"}>{confirmation}</div> : null;

  return (
    <section aria-labelledby={titleId} data-testid="cart-upsell">
      <h2 id={titleId} className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-pine">
        Complete Your Christmas Look
      </h2>
      <p className="mt-0.5 text-[0.9375rem] text-muted">Add the finishing touches to your Christmas tree.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {offers.map((a) => {
          const v = a.variants[0];
          const img = a.images[0];
          const adding = busy === v.id;
          return (
            <li key={a.handle} className="flex items-center gap-3 rounded-2xl border border-line/80 bg-surface p-2 pr-2.5">
              <span aria-hidden className="relative block size-12 shrink-0 overflow-hidden rounded-xl bg-ivory">
                {img ? <Image src={img.src} alt="" fill sizes="48px" className="object-cover" /> : <AccessoryIcon handle={a.handle} className="absolute inset-0 m-auto size-7 text-pine" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-semibold leading-snug text-ink">{a.title}</span>
                <span className="block text-sm tabular-nums text-muted">{formatPrice(v.price.amountCents)}</span>
              </span>
              <button
                type="button"
                onClick={() => void add(v.id, a.title, v.price.amountCents, a.id)}
                disabled={busy !== null}
                aria-busy={adding || undefined}
                className="glass glass-hover glass-press min-h-11 min-w-[4.75rem] shrink-0 rounded-full px-4 text-[0.9375rem] font-semibold text-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine disabled:cursor-wait disabled:opacity-60"
                data-testid="upsell-add"
              >
                {adding ? "Adding…" : "Add"}
                <span className="sr-only">
                  {" "}
                  {a.title}, {formatPrice(v.price.amountCents)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {confirmation}
    </section>
  );
}
