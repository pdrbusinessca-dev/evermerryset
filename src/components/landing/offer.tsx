"use client";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { variantFor, type Product } from "@/lib/commerce/types";
import { sizeName } from "@/lib/commerce/sizes";
import { addToCart, useCartLines } from "@/lib/cart";
import { selectSize, useSelectedSize } from "@/lib/selection";
import { metaContents, trackMeta } from "@/lib/analytics/meta-client";
import { metaContentId, metaContentName } from "@/lib/analytics/meta";
import { formatPrice } from "@/lib/format";
import { openCart } from "@/lib/ui-events";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { SizeCards } from "@/components/product/size-cards";
import { Gallery } from "@/components/product/gallery";
import { ProductInfo } from "@/components/product/product-info";
import { AccessoryPicker } from "@/components/product/accessory-picker";
import { DeliveryEstimator } from "@/components/product/delivery-estimator";
import { ExpressCountdown } from "@/components/product/express-countdown";
import { RatingLine } from "@/components/reviews/rating-summary";
import { PaymentInfo } from "@/components/payments/payment-info";
import type { RatingSummary } from "@/lib/reviews/types";

function defaultOptions(p: Product) {
  const v = p.variants.find((x) => x.availableForSale) ?? p.variants[0];
  return Object.fromEntries(v.selectedOptions.map((o) => [o.name, o.value]));
}

/**
 * The purchase core: one product (the tree, in two sizes) plus independent,
 * optional accessories. Each item goes to the cart as its own line at its own
 * price; there is no combined or bundle price.
 */
export function Offer({
  tree,
  accessories = [],
  rating = null,
  ratingSource = null,
  shopPay = false,
  checkout = false,
}: {
  tree: Product;
  accessories?: Product[];
  /** Genuine review data only; null shows no stars or numbers. */
  rating?: RatingSummary;
  /** Where the reviews behind `rating` were first published (another site); null for EverMerry's own. */
  ratingSource?: string | null;
  /** True only when the Shopify checkout reports Shop Pay enabled. */
  shopPay?: boolean;
  checkout?: boolean;
}) {
  // Size is shared with the size comparison further down the page (one selection, one variant).
  const defaults = useMemo(() => defaultOptions(tree), [tree]);
  const sizeValues = useMemo(
    () => tree.variants.filter((v) => v.availableForSale).flatMap((v) => v.selectedOptions.filter((o) => o.name === "Size").map((o) => o.value)),
    [tree],
  );
  const size = useSelectedSize(sizeValues, defaults.Size ?? "");
  const options = useMemo(() => ("Size" in defaults ? { ...defaults, Size: size } : defaults), [defaults, size]);
  // Selected accessory handles. Kept as is when the tree size changes.
  const [extras, setExtras] = useState<string[]>([]);
  const cartLines = useCartLines();
  const [qty, setQty] = useState(1);
  // Brief confirmation after adding (the cart drawer also opens).
  const [justAdded, setJustAdded] = useState(0);
  const addedTimer = useRef<number | undefined>(undefined);
  const [showBar, setShowBar] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const viewed = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);

  const variant = useMemo(() => variantFor(tree, options), [tree, options]);
  const available = tree.availableForSale && variant.availableForSale;
  const sizeLabel = tree.options.length ? sizeName(variant.title) : null;

  // Never add an accessory that is already in the cart (no accidental duplicates).
  const chosen = accessories
    .filter((a) => extras.includes(a.handle) && !cartLines.some((l) => l.variantId === a.variants[0].id))
    .map((a) => ({ product: a, variant: a.variants[0] }));
  const treeTotal = variant.price.amountCents * qty;
  const total = treeTotal + chosen.reduce((s, c) => s + c.variant.price.amountCents, 0);
  const showTotal = chosen.length > 0 || qty > 1;

  const toggle = (handle: string) => setExtras((e) => (e.includes(handle) ? e.filter((h) => h !== handle) : [...e, handle]));

  // ViewContent once, when the offer is first really seen: 30% of the section visible, or the section
  // filling 30% of the screen (a tall section can never be 30% visible on a short screen).
  useEffect(() => {
    if (!sectionRef.current) return;
    const io = new IntersectionObserver(([e]) => {
      const seen = e.intersectionRatio >= 0.3 || e.intersectionRect.height >= 0.3 * (e.rootBounds?.height ?? window.innerHeight);
      if (e.isIntersecting && seen && !viewed.current) {
        viewed.current = true;
        trackMeta("ViewContent", {
          value: variant.price.amountCents / 100,
          contentIds: [metaContentId(variant.id)],
          contentName: metaContentName(tree.title, variant.title),
          contents: metaContents([{ variantId: variant.id, quantity: 1, priceCents: variant.price.amountCents }]),
          productIds: [metaContentId(tree.id)],
        });
      }
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    io.observe(sectionRef.current);
    return () => io.disconnect();
  }, [variant, tree]);

  // Sticky mobile bar once the main Add to cart has scrolled away,
  // hidden again when the footer comes into view.
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!addRef.current) return;
    let passed = false;
    let footerVisible = false;
    const update = () => setShowBar(passed && !footerVisible);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === footer) footerVisible = e.isIntersecting;
        else passed = !e.isIntersecting && e.boundingClientRect.top < 0;
      }
      update();
    });
    io.observe(addRef.current);
    if (footer) io.observe(footer);
    return () => io.disconnect();
  }, []);

  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  async function add() {
    if (adding) return;
    setAdding(true);
    setAddError(null);
    // Separate cart lines: the tree, then one line per selected accessory, in one Shopify cart call.
    const result = await addToCart([{ variantId: variant.id, quantity: qty }, ...chosen.map((c) => ({ variantId: c.variant.id, quantity: 1 }))]);
    setAdding(false);
    if (!result.ok) {
      setAddError(result.message ?? "We couldn't add that to your cart. Please try again.");
      return;
    }
    // AddToCart only after Shopify has confirmed the lines (or, without Shopify, after the cart stored them).
    const added = [
      { product: tree, variant, quantity: qty },
      ...chosen.map((c) => ({ product: c.product, variant: c.variant, quantity: 1 })),
    ];
    trackMeta("AddToCart", {
      value: total / 100,
      contentIds: added.map((a) => metaContentId(a.variant.id)),
      contentName: added.map((a) => metaContentName(a.product.title, a.variant.title)).join(" + "),
      contents: metaContents(added.map((a) => ({ variantId: a.variant.id, quantity: a.quantity, priceCents: a.variant.price.amountCents }))),
      productIds: added.map((a) => metaContentId(a.product.id)),
      numItems: qty + chosen.length,
    });
    setExtras([]);
    setJustAdded(1);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setJustAdded(0), 2400);
    openCart();
  }

  const barTitle = `${tree.title}${sizeLabel ? `, ${sizeLabel}` : ""}${chosen.length ? ` + ${chosen.length} accessor${chosen.length === 1 ? "y" : "ies"}` : ""}`;

  return (
    <section ref={sectionRef} id="offer" aria-labelledby="offer-title" className="after-hero scroll-mt-16 bg-snow font-ui pb-16 pt-8 sm:pb-24 sm:pt-12">
      <div className="mx-auto grid max-w-(--container-site) gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12">

        {/* Gallery */}
        <div className="rise-in min-w-0 lg:col-span-7">
          <div className="lg:sticky lg:top-24">
            <Gallery images={tree.images} title={tree.title} />
          </div>
        </div>

        {/* Product information and purchase */}
        <div className="rise-in rise-in-late flex min-w-0 flex-col gap-6 lg:col-span-5">
          {/* 1. Product identity: title and genuine rating */}
          <div>
            <h2 id="offer-title" className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.025em] text-pine text-balance sm:text-[2rem] lg:text-[2.25rem]">
              {tree.title}
            </h2>
            <RatingLine summary={rating} source={ratingSource} />
          </div>
          {/* 2. Size */}
          <SizeCards tree={tree} value={options.Size ?? ""} onChange={selectSize} />

          {/* 3. The one prominent price, following the selected size */}
          <div id="tree-price" className="-mt-1">
            <p className="flex items-baseline gap-2">
              <span className="text-[2.375rem] font-medium leading-none tracking-[-0.035em] tabular-nums text-ink sm:text-[2.625rem]">{formatPrice(variant.price.amountCents)}</span>
              <span className="text-[0.8125rem] font-semibold tracking-[0.04em] text-muted">CAD</span>
            </p>
            <p className="mt-1 text-[0.8125rem] text-muted" data-testid="tax-note">
              Prices exclude applicable taxes. Taxes are calculated at checkout.
            </p>
            <p className="mt-2 text-[0.875rem] text-muted">
              {/* Both sizes: built-in lights and pine cones (owner, 13 Dec 2026); the count of 40 is confirmed for 6 ft only. */}
              {variant.title === "6 ft"
                ? "Includes the tree with built-in LED lights, its stand and 40 decorative pine cones."
                : "Includes the tree with built-in LED lights, its stand and decorative pine cones."}
            </p>
          </div>

          {/* 4. Express cutoff countdown (Toronto time), then the delivery check */}
          <ExpressCountdown />
          <DeliveryEstimator anchor="delivery-check" />

          {/* Optional accessories, each added as its own cart line */}
          {accessories.length > 0 && (
            <AccessoryPicker accessories={accessories} selected={extras} onToggle={toggle} inCart={(id) => cartLines.some((l) => l.variantId === id)} />
          )}

          {/* 6. Purchase: a compact total only when it says more than the price above */}
          <div className="@container flex flex-col gap-3 border-t border-line/70 pt-5" data-testid="purchase">
            {showTotal ? (
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="min-w-0 text-sm text-muted" data-testid="offer-summary">
                  {sizeLabel ? `${sizeLabel} tree` : tree.title}
                  {qty > 1 ? ` × ${qty}` : ""}
                  {chosen.length ? ` + ${chosen.length} ${chosen.length === 1 ? "accessory" : "accessories"}` : ""}
                </p>
                <p id="offer-price" className="flex items-baseline gap-1.5" aria-live="polite">
                  <span className="text-sm font-semibold text-pine">Total</span>
                  <span className="relative inline-flex overflow-hidden">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <m.span key={total} className="text-xl font-medium leading-none tracking-[-0.02em] tabular-nums text-ink" initial={{ y: "60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-60%", opacity: 0 }} transition={{ duration: 0.35 }}>
                        {formatPrice(total)}
                      </m.span>
                    </AnimatePresence>
                  </span>
                  <span className="text-sm text-muted">CAD</span>
                </p>
              </div>
            ) : (
              // Same as the price above: announced for screen readers, not shown twice.
              <p id="offer-price" className="sr-only" aria-live="polite" data-testid="offer-summary">
                Total {formatPrice(total)} CAD
              </p>
            )}
            {/* Side by side when the column is wide (desktop); stacked, button full width, when narrow. */}
            <div className="flex flex-col items-start gap-3 @[22rem]:flex-row @[22rem]:items-stretch">
              <QuantityStepper value={qty} onChange={setQty} label={`Quantity for ${tree.title}`} />
              <Button ref={addRef} onClick={() => void add()} disabled={!available || adding} aria-busy={adding || undefined} className="min-h-[3.25rem] w-full flex-1 gap-2 text-[1rem] font-bold tracking-[-0.005em] @[22rem]:w-auto" data-added={justAdded ? "true" : undefined}>
                {justAdded > 0 && (
                  <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                )}
                {!available ? "Unavailable" : adding ? "Adding…" : "Add to cart"}
              </Button>
            </div>
            <p role="status" className="text-sm font-semibold text-pine empty:-mt-3" data-testid="add-status">
              {justAdded > 0 ? "Added to your cart." : ""}
            </p>
            {addError && (
              <p role="alert" className="text-sm font-semibold text-holly-dark" data-testid="add-error">
                {addError}
              </p>
            )}
            <p className="text-sm text-muted">Shipping and taxes are shown at checkout before you pay.</p>
          </div>

          {/* Payment reassurance (only what the real checkout supports) */}
          <PaymentInfo shopPay={shopPay} checkout={checkout} />

        </div>

        <ProductInfo tree={tree} variant={variant} />
      </div>

      {/* Mobile sticky purchase bar */}
      <AnimatePresence>
        {showBar && (
          <m.div
            data-bottom-ui
            className="glass fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-x-0 border-b-0 px-4 py-3 [--glass-light-fill:rgb(250_249_245/0.78)] md:hidden"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{barTitle}</p>
                <p className="text-sm text-muted">{formatPrice(total)} total</p>
              </div>
              <Button onClick={() => void add()} disabled={!available || adding} className="shrink-0" aria-label={`Add ${barTitle} to cart`}>
                Add to cart
              </Button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
