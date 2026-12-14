"use client";
import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { publishable, specsFor, type Product, type Variant, type Spec } from "@/lib/commerce/types";
import { sizeName } from "@/lib/commerce/sizes";
import { electrical, includedFor, overview, weightsAndDimensions, type OverviewItem } from "@/content/product-info";
import { business, phoneHref, policy } from "@/config/site";
import { SpecValue } from "./spec-value";

/** Size-specific figures from the catalog, minus rows shown elsewhere in the panel. */
const SHOWN_ELSEWHERE = new Set(["Size", "Dimensions", "Included"]);

/**
 * Editorial product information: a four-figure overview, then a single-open
 * accordion (WAI-ARIA accordion pattern: buttons in headings, aria-expanded,
 * aria-controls, labelled regions, arrow/Home/End navigation between headers).
 */
export function ProductInfo({ tree, variant }: { tree: Product; variant: Variant }) {
  const size = variant.title;
  const label = sizeName(size);
  const features = specsFor(tree, variant).filter((s) => !SHOWN_ELSEWHERE.has(s.label));
  const lights = features.find((s) => s.label === "Lights");
  const cones = features.find((s) => s.label === "Pine cones");

  const returnTerms = (
    [
      ["Return window", policy.returnWindow],
      ["Item condition", policy.returnCondition],
      ["Return shipping", policy.returnShippingCost],
      ["Refund method", policy.refundMethod],
    ] as [string, string | null][]
  ).filter((t): t is [string, string] => Boolean(t[1]));

  const sections: { id: string; title: string; body: ReactNode }[] = [
    {
      id: "highlights",
      title: "Product Details",
      body: (
        <ul className="flex flex-col gap-2.5">
          <Bullet>Two sizes: Standard 6 ft (72&quot;) and Large 7 ft (84&quot;).</Bullet>
          <Bullet>A full shape in a modern style.</Bullet>
          {publishable(lights) && (
            <Bullet>
              Lighting: <SpecValue spec={lights} />
            </Bullet>
          )}
          {publishable(cones) && <Bullet>Includes 40 decorative pine cones.</Bullet>}
          <Bullet>Arrives with its stand and an instruction manual.</Bullet>
          <Bullet>Make it your own with an optional ornament set, warm white string lights and a star topper, sold separately.</Bullet>
        </ul>
      ),
    },
    {
      id: "dimensions",
      title: "Dimensions & Specifications",
      body: <SpecList specs={weightsAndDimensions(size)} />,
    },
    {
      id: "features",
      title: "Lighting & Features",
      body: (
        <>
          <SpecList specs={[...features, ...electrical(size)]} />
          {size !== "6 ft" && <p className="mt-3 text-muted">Detailed lighting figures are listed for the Standard 6 ft tree.</p>}
        </>
      ),
    },
    {
      id: "included",
      title: "What's Included",
      body: (
        <>
          <ul className="flex flex-col gap-2.5" aria-label="In the box">
            {includedFor(size).map((i) => (
              <Bullet key={i}>{i}</Bullet>
            ))}
          </ul>
          <p className="mt-4 border-t border-line/70 pt-4 text-muted">
            The ornament set, warm white string lights and star topper are{" "}
            <Link href="/#accessories" className="text-ink underline underline-offset-4">
              optional accessories
            </Link>{" "}
            sold separately. They are not included with the tree.
          </p>
        </>
      ),
    },
    {
      id: "setup",
      title: "Setup & Care",
      body: (
        <ol className="flex flex-col gap-3">
          <Step n={1} title="Assemble">
            Follow the instruction manual included in the box. Set the stand on a flat, level floor before fitting the tree.
          </Step>
          <Step n={2} title="Shape the branches">
            Work from the bottom of the tree up, separating each branch and spreading its tips outward to fill any gaps.
          </Step>
          <Step n={3} title="Indoor use">
            For indoor use. Keep the tree away from fireplaces, heaters and open flames, and unplug any lights before leaving the room or going to bed.
          </Step>
          <Step n={4} title="After the season">
            Take the tree apart in reverse order and store it in a cool, dry place.
          </Step>
        </ol>
      ),
    },
    {
      id: "returns",
      title: "Returns & Warranty",
      body: (
        <>
          <dl className="divide-y divide-line/70">
            {/* Only confirmed terms are listed; missing ones are tracked in docs/OWNER_DECISIONS.md.
                The supplier's warranty is not presented as an EverMerry guarantee. */}
            {returnTerms.map(([label, value]) => (
              <Row key={label} label={label}>
                {value}
              </Row>
            ))}
          </dl>
          <p className={returnTerms.length ? "mt-4 text-ink" : "text-ink"}>
            Returns and refunds are handled under our{" "}
            <Link href="/policies/returns" className="font-medium text-pine underline decoration-candle underline-offset-4">
              Returns &amp; Refunds Policy
            </Link>
            . For help with an order, call{" "}
            <a href={phoneHref} className="font-medium text-pine underline decoration-candle underline-offset-4">
              {business.phone}
            </a>
            .
          </p>
        </>
      ),
    },
  ];

  const [open, setOpen] = useState<string | null>(null);
  const uid = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = sections.length;
    const to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    buttons.current[to]?.focus();
  }

  return (
    <section id="details" aria-labelledby="details-title" className="scroll-mt-24 border-t border-line pt-12 font-ui sm:pt-16 lg:col-span-12">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <h2 id="details-title" className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.025em] text-pine sm:text-[2rem] lg:text-[2.25rem]">
            Product information
          </h2>
          <p className="mt-3 max-w-sm text-muted" data-testid="details-size">
            Shown for the {label} tree. Change the size above to see its figures.
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-10 lg:col-span-8">
          {/* Product overview */}
          <div aria-labelledby="overview-title" role="group">
            <h3 id="overview-title" className="text-[1.125rem] font-semibold tracking-[-0.012em] text-pine">
              Product overview
            </h3>
            <dl className="mt-4 grid grid-cols-2 gap-x-5 sm:gap-x-10" data-testid="overview">
              {overview(size).filter((o) => publishable(o.spec)).map((o) => (
                <div key={o.spec.label} className="relative min-w-0 border-t border-line/70 py-4 pl-[3.25rem] sm:py-5 sm:pl-[3.75rem]">
                  <dt className="text-[0.875rem] font-medium text-muted">
                    <OverviewIcon kind={o.icon} />
                    {o.spec.label}
                  </dt>
                  <dd className="mt-1 text-base font-semibold tracking-[-0.01em] tabular-nums text-pine sm:text-[1.0625rem]">
                    <SpecValue spec={o.spec} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Accordion */}
          <div className="glass rounded-[1.75rem] px-4 sm:px-7" data-testid="info-accordion">
            {sections.map((s, i) => {
              const isOpen = open === s.id;
              const btn = `${uid}-${s.id}-btn`;
              const panel = `${uid}-${s.id}-panel`;
              return (
                <div key={s.id} className={i > 0 ? "border-t border-line/70" : ""}>
                  <h3 className="m-0">
                    <button
                      ref={(el) => {
                        buttons.current[i] = el;
                      }}
                      id={btn}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panel}
                      onClick={() => setOpen(isOpen ? null : s.id)}
                      onKeyDown={(e) => onKey(e, i)}
                      className="group flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-[1.0625rem] font-semibold tracking-[-0.012em] text-pine sm:text-[1.125rem]"
                    >
                      <span className="relative">
                        {s.title}
                        <span aria-hidden className={`absolute -bottom-1 left-0 h-px bg-candle transition-[width] duration-500 ${isOpen ? "w-full" : "w-0 group-hover:w-6"}`} />
                      </span>
                      <span aria-hidden className={`relative flex size-8 shrink-0 items-center justify-center rounded-full border bg-white/70 shadow-[inset_0_1px_0_white,0_2px_6px_-2px_rgb(14_36_29/0.18)] transition-colors duration-300 ${isOpen ? "border-candle" : "border-line group-hover:border-candle"}`}>
                        <span className="absolute h-px w-3 bg-pine" />
                        <span className={`absolute h-3 w-px bg-pine transition-transform duration-300 ${isOpen ? "scale-y-0" : "scale-y-100"}`} data-plus={isOpen ? "minus" : "plus"} />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={panel}
                    role="region"
                    aria-labelledby={btn}
                    inert={!isOpen}
                    className={`grid transition-[grid-template-rows,visibility] duration-400 ease-out motion-reduce:transition-none ${isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-6 text-[0.95rem] leading-relaxed text-ink">{s.body}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Bullet({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rotate-45 bg-candle" />
      <span>{children}</span>
    </li>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.75rem_1fr] gap-2">
      <span aria-hidden className="font-semibold tabular-nums leading-relaxed text-pine">
        {n}.
      </span>
      <span>
        <span className="font-semibold text-pine">{title}. </span>
        {children}
      </span>
    </li>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function SpecList({ specs }: { specs: Spec[] }) {
  return (
    <dl className="divide-y divide-line/70">
      {specs.filter(publishable).map((s) => (
        <Row key={s.label} label={s.label}>
          <SpecValue spec={s} />
        </Row>
      ))}
    </dl>
  );
}

/** Thin line icons, gold-accented. Decorative only. */
function OverviewIcon({ kind }: { kind: OverviewItem["icon"] }) {
  const paths: Record<OverviewItem["icon"], ReactNode> = {
    weight: (
      <>
        <path d="M8 9h12l3 14H5L8 9Z" />
        <circle cx="14" cy="6.5" r="2.5" className="stroke-candle" />
      </>
    ),
    shape: (
      <>
        <path d="M14 3 6 15h4l-5 8h18l-5-8h4L14 3Z" />
        <path d="M14 23v3" className="stroke-candle" />
      </>
    ),
    style: (
      <>
        <path d="M14 3l2.6 7.4H24l-6 4.6 2.3 7.5L14 18l-6.3 4.5L10 15l-6-4.6h7.4L14 3Z" />
        <path d="M9 26h10" className="stroke-candle" />
      </>
    ),
    power: (
      <>
        <path d="M15.5 3 7 16h6l-1.5 9L20 12h-6l1.5-9Z" />
        <path d="M4 26h20" className="stroke-candle" />
      </>
    ),
  };
  return (
    <span aria-hidden className="absolute left-0 top-4 flex size-10 shrink-0 items-center sm:top-5 justify-center rounded-full bg-ivory text-pine sm:size-11">
      <svg viewBox="0 0 28 28" className="size-5 sm:size-6" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
        {paths[kind]}
      </svg>
    </span>
  );
}
