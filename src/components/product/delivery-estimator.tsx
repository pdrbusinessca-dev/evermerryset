"use client";
import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { deliveryServices as svc, whatsapp, whatsappUrl } from "@/config/site";
import { WhatsAppIcon } from "@/components/support/whatsapp-icon";
import { normalizePostalCode, zoneFor } from "@/config/delivery-zones";
import { beforeSameDayCutoff, deliveryFor } from "@/lib/delivery";

const STORAGE_KEY = "em_postal_v1"; // this browser session only

const noSubscribe = () => () => {};
function readSaved(): string | null {
  try {
    const v = sessionStorage.getItem(STORAGE_KEY);
    return v && normalizePostalCode(v) ? v : null;
  } catch {
    return null;
  }
}

type Result =
  | { kind: "invalid" }
  /** Verified Toronto zone: same-day before the cutoff (Toronto time), otherwise within `withinDays`. */
  | { kind: "same-day"; code: string; beforeCutoff: boolean; withinDays: number; free: boolean }
  /** Farther areas: a calendar-day window, never same-day. */
  | { kind: "window"; code: string; minDays: number; maxDays: number; free: boolean }
  /** Not in any configured zone: no estimate, ask the customer to contact us. */
  | { kind: "unlisted"; code: string };

function check(input: string, now: Date = new Date()): Result {
  const code = normalizePostalCode(input);
  if (!code) return { kind: "invalid" };
  const zone = zoneFor(code);
  const policy = zone ? deliveryFor(zone.region) : null;
  if (!zone || !policy) return { kind: "unlisted", code };
  const free = zone.region === svc.freeStandardRegion;
  const sameDayFsa = svc.sameDay.eligibleFsas === null || svc.sameDay.eligibleFsas.includes(code.slice(0, 3));
  if (policy.sameDay && zone.region === svc.sameDay.region && sameDayFsa) {
    return { kind: "same-day", code, beforeCutoff: beforeSameDayCutoff(now), withinDays: policy.withinDays, free };
  }
  if (!policy.sameDay) return { kind: "window", code, minDays: policy.minDays, maxDays: policy.maxDays, free };
  // A Toronto code outside a configured same-day list: no same-day claim, the after-cutoff estimate only.
  return { kind: "window", code, minDays: 0, maxDays: policy.withinDays, free };
}

/* Result icons: thin lines, forest green with a champagne accent (as elsewhere on the site). */
const CheckMark = () => (
  <svg viewBox="0 0 28 28" aria-hidden className="size-7 shrink-0" fill="none" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="14" cy="14" r="12" className="fill-pine stroke-pine" />
    <path d="m8.8 14.4 3.5 3.5 7-7.4" className="stroke-snow" strokeWidth={1.9} />
  </svg>
);
const Van = () => (
  <svg viewBox="0 0 28 28" aria-hidden className="size-7 shrink-0 fill-none stroke-pine" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 8.5h13v11h-13z" />
    <path d="M15.5 12h5.2l3.8 4.2v3.3h-9" />
    <circle cx="7.5" cy="20.5" r="2.1" className="fill-snow" />
    <circle cx="20" cy="20.5" r="2.1" className="fill-snow" />
    <path d="M5.5 12.5h6" className="stroke-candle" />
  </svg>
);

/**
 * Postal code delivery checker. The zone comes from the code's FSA
 * (src/config/delivery-zones.ts) and the promise from `site.delivery` /
 * `deliveryServices.sameDay`. Toronto codes: same-day before 12:00 PM Toronto
 * time (decided at the moment of the check, whatever the device's time zone),
 * otherwise within 2 days. Farther codes: 1–3 days, never same-day. Codes in
 * no configured zone: no estimate, contact us. Shopify's checkout stays
 * authoritative for shipping.
 */
export function DeliveryEstimator({ anchor }: { anchor?: string } = {}) {
  const uid = useId();
  const id = anchor ?? uid;
  // A code already checked in this session is shown again, not asked for twice.
  const saved = useSyncExternalStore(noSubscribe, readSaved, () => null);
  const [draft, setDraft] = useState<string | null>(null);
  const [checked, setChecked] = useState<Result | null>(null);
  const value = draft ?? saved ?? "";
  const result = checked ?? (draft === null && saved ? check(saved) : null);
  const setValue = (v: string) => setDraft(v);

  const [checking, setChecking] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // The lookup is local and instant; the checking state lasts one frame,
    // and is where a future carrier/Shopify lookup would wait.
    setChecking(true);
    requestAnimationFrame(() => {
      setChecking(false);
      resolve();
    });
  }

  function resolve() {
    const r = check(value);
    setChecked(r);
    if (r.kind === "invalid") return;
    setValue(r.code);
    try {
      sessionStorage.setItem(STORAGE_KEY, r.code);
    } catch {
      /* not remembered */
    }
  }

  const invalid = result?.kind === "invalid";
  return (
    <section id={anchor} aria-labelledby={`${id}-title`} data-testid="delivery-estimator" className="@container scroll-mt-28 border-y border-line/70 py-4">
      <h3 id={`${id}-title`} className="flex items-center gap-2 text-[0.9375rem] font-medium tracking-[-0.01em] text-pine">
        <svg viewBox="0 0 24 24" aria-hidden className="size-5 text-pine" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 6.5h11v9H3zM14 9.5h3.6l3.4 3.3v2.7h-7" />
          <circle cx="7" cy="17" r="1.8" className="fill-snow stroke-candle" />
          <circle cx="17" cy="17" r="1.8" className="fill-snow stroke-candle" />
        </svg>
        Check Delivery Availability
      </h3>
      <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-2 @sm:flex-row">
        <label htmlFor={`${id}-input`} className="sr-only">
          Postal code
        </label>
        <input
          id={`${id}-input`}
          name="postal-code"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter your postal code (e.g. M2N 6X7)"
          autoComplete="postal-code"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={8}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-result`}
          className={`min-h-11 min-w-0 flex-1 rounded-full border bg-white/75 px-4 text-base text-ink @sm:px-3.5 @sm:text-[0.9375rem] shadow-[inset_0_1px_2px_rgb(14_36_29/0.08)] transition-[border-color,background-color] duration-200 placeholder:text-muted/80 focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pine ${invalid ? "border-holly" : "border-line/80"}`}
        />
        <button
          type="submit"
          disabled={checking}
          aria-busy={checking || undefined}
          className="glass glass-hover glass-press min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold text-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-holly disabled:cursor-progress"
        >
          {checking ? "Checking…" : "Check Delivery"}
        </button>
      </form>
      <div id={`${id}-result`} role="status" aria-live="polite" data-testid="delivery-result" className="text-sm">
        {result?.kind === "invalid" && (
          <p className="mt-2 text-holly" data-state="invalid">
            Please enter a complete Canadian postal code, for example M2N 6X7.
          </p>
        )}
        {result?.kind === "same-day" && (
          <div
            className="mt-3 flex gap-3 rounded-2xl border border-pine/25 bg-surface px-4 py-3.5 shadow-[0_10px_24px_-20px_rgb(14_36_29/0.5)]"
            data-state={result.beforeCutoff ? "same-day" : "same-day-after-cutoff"}
          >
            {result.beforeCutoff ? <CheckMark /> : <Van />}
            <div className="min-w-0">
              {result.beforeCutoff ? (
                <>
                  <p className="text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] text-pine" data-testid="delivery-headline">
                    Great news! Same-day delivery may be available for your area when you order before {svc.sameDay.cutoffLabel}.
                  </p>
                  <p className="mt-1 text-[0.9375rem] font-medium leading-snug text-ink">
                    Orders placed after {svc.sameDay.cutoffLabel} are estimated to arrive within {result.withinDays} calendar days.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] text-pine" data-testid="delivery-headline">
                    Great news! We deliver to your area.
                  </p>
                  <p className="mt-1 text-[0.9375rem] font-medium leading-snug text-ink">
                    Orders placed after {svc.sameDay.cutoffLabel} are estimated to arrive within {result.withinDays} calendar days.
                  </p>
                </>
              )}
              {result.free && (
                <p className="mt-1 text-[0.9375rem] font-medium text-pine" data-testid="delivery-free">
                  Free standard delivery.
                </p>
              )}
              <p className="mt-1.5 text-sm leading-snug text-muted">
                {result.beforeCutoff
                  ? `Same-day delivery is ${svc.sameDay.conditions}; the cutoff is ${svc.sameDay.cutoffLabel} Toronto local time.`
                  : `Same-day delivery may be available for orders placed before ${svc.sameDay.cutoffLabel} (Toronto local time), ${svc.sameDay.conditions}.`}{" "}
                {result.code}. Your delivery details are confirmed at checkout.
              </p>
            </div>
          </div>
        )}
        {result?.kind === "window" && (
          <div className="mt-3 flex gap-3 rounded-2xl border border-line/80 bg-surface px-4 py-3.5" data-state="farther">
            <Van />
            <div className="min-w-0">
              <p className="text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] text-pine" data-testid="delivery-headline">
                Great news! We deliver to your area.
              </p>
              <p className="mt-1 text-[0.9375rem] font-medium leading-snug text-ink">
                {result.minDays > 0
                  ? `Estimated delivery: ${result.minDays}–${result.maxDays} calendar days after purchase.`
                  : `Estimated delivery: within ${result.maxDays} calendar days after purchase.`}
              </p>
              {result.free && (
                <p className="mt-1 text-[0.9375rem] font-medium text-pine" data-testid="delivery-free">
                  Free standard delivery.
                </p>
              )}
              <p className="mt-1.5 text-sm leading-snug text-muted">
                {result.code}. An estimate, not a guarantee.{result.free ? " Your delivery details are confirmed at checkout." : " Shipping options and costs are confirmed at checkout."}
              </p>
            </div>
          </div>
        )}
        {result?.kind === "unlisted" && (
          <p className="mt-3 text-ink" data-state="unlisted">
            We can&apos;t confirm delivery to {result.code} online yet. Please{" "}
            <Link href="/contact" className="text-pine underline underline-offset-4">
              contact us
            </Link>{" "}
            and we&apos;ll check your area for you.
          </p>
        )}
        {result && result.kind !== "invalid" && (
          <a
            href={whatsappUrl(whatsapp.productQuestion)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-pine underline decoration-line underline-offset-4 hover:decoration-pine"
            data-testid="delivery-whatsapp"
          >
            <WhatsAppIcon className="size-4" />
            Questions about delivery? Ask us on WhatsApp
            <span className="sr-only"> (opens WhatsApp)</span>
          </a>
        )}
      </div>
    </section>
  );
}
