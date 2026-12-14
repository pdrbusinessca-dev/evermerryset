"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { firstOrderOffer as offer } from "@/config/site";
import { readConsent } from "@/lib/consent";
import { SAVED_CODE_KEY } from "@/lib/discount";

const SEEN_KEY = "em_offer_seen_v1"; // shown once per browser, whatever the customer did
const MIN_TIME_MS = 25_000; // never on arrival: the visitor has had time to look around
const MOBILE_DELAY_MS = 45_000;
const MOBILE_SCROLL = 0.45; // and has scrolled through a good part of the page

function seen(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return true; // storage blocked: we couldn't remember a dismissal, so don't show it at all
  }
}
function markSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, new Date().toISOString());
  } catch {
    /* not remembered */
  }
}
/** Something else already has the customer's attention: cookie choice, cart drawer, photo viewer, WhatsApp panel. */
function busy(): boolean {
  if (!readConsent()) return true;
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"], .wa-panel'));
}

/**
 * First-order offer (5% off with the code in `firstOrderOffer`). Mounted only
 * when the code is verified in Shopify. Desktop: shown when the pointer leaves
 * through the top of the window, after MIN_TIME_MS. Touch screens: after
 * MOBILE_DELAY_MS once the visitor has scrolled MOBILE_SCROLL of the page.
 * Shown at most once per browser; never on the cart or policy pages.
 */
export function FirstOrderOffer() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const excluded = pathname.startsWith("/cart") || pathname.startsWith("/policies");

  const show = useCallback(() => {
    if (seen() || busy()) return false;
    returnFocus.current = document.activeElement as HTMLElement;
    markSeen();
    setOpen(true);
    return true;
  }, []);

  useEffect(() => {
    if (excluded || seen()) return;
    const start = performance.now();
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (fine) {
      const onOut = (e: MouseEvent) => {
        if (e.relatedTarget === null && e.clientY <= 0 && performance.now() - start >= MIN_TIME_MS && show()) {
          document.removeEventListener("mouseout", onOut);
        }
      };
      document.addEventListener("mouseout", onOut);
      return () => document.removeEventListener("mouseout", onOut);
    }
    const timer = window.setInterval(() => {
      const depth = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
      if (performance.now() - start >= MOBILE_DELAY_MS && depth >= MOBILE_SCROLL && show()) window.clearInterval(timer);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [excluded, show]);

  const close = useCallback(() => {
    setOpen(false);
    returnFocus.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => dialog.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && dialog.current) {
        const f = dialog.current.querySelectorAll<HTMLElement>("button, a[href]");
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  function claim() {
    try {
      sessionStorage.setItem(SAVED_CODE_KEY, offer.code);
    } catch {
      /* the code is still shown to copy */
    }
    setClaimed(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center sm:p-6" data-testid="first-order-offer">
      <div aria-hidden className="absolute inset-0 bg-night/40 backdrop-blur-[2px]" onClick={close} />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="offer-dialog-title"
        aria-describedby="offer-dialog-body"
        className="relative w-full max-w-[26rem] rounded-[1.75rem] bg-surface px-6 pb-6 pt-7 text-center shadow-[0_30px_80px_-30px_rgb(14_36_29/0.55)] motion-safe:animate-[wa-panel-in_0.35s_cubic-bezier(0.2,0.8,0.2,1)] sm:px-8 sm:pb-8"
      >
        <button
          type="button"
          onClick={close}
          className="absolute right-3 top-3 inline-flex size-11 items-center justify-center rounded-full text-pine hover:bg-frost focus-visible:outline-2 focus-visible:outline-pine"
          aria-label="Close"
          data-autofocus={claimed ? undefined : ""}
        >
          <svg viewBox="0 0 20 20" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
            <path d="M5 5l10 10M15 5 5 15" />
          </svg>
        </button>
        <span aria-hidden className="mx-auto block h-px w-10 bg-candle" />
        <h2 id="offer-dialog-title" className="mt-4 px-6 text-balance text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-pine">
          {offer.headline}
        </h2>
        <p id="offer-dialog-body" className="mt-2 text-[1.0625rem] leading-relaxed text-ink/85">
          {offer.body}
        </p>
        {!claimed ? (
          <button
            type="button"
            onClick={claim}
            className="glass-red btn-sheen glass-press mt-6 inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full px-6 text-[1.0625rem] font-bold tracking-[0.02em]"
            data-testid="offer-claim"
          >
            {offer.cta}
          </button>
        ) : (
          <div className="mt-6" role="status">
            <p className="text-[0.9375rem] text-muted">Your code</p>
            <p className="mt-1 text-[1.75rem] font-semibold tracking-[0.12em] text-pine" data-testid="offer-code">
              {offer.code}
            </p>
            <p className="mt-2 text-[0.9375rem] text-ink">It&apos;s saved in your cart; Shopify applies it at checkout. First orders only.</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={copy} data-autofocus="" className="glass glass-hover glass-press min-h-12 flex-1 rounded-full px-5 font-semibold text-pine">
                {copied ? "Copied" : "Copy code"}
              </button>
              <button type="button" onClick={close} className="glass-pine glass-press min-h-12 flex-1 rounded-full px-5 font-semibold">
                Continue shopping
              </button>
            </div>
          </div>
        )}
        <p className="mt-4 text-sm text-muted">For your first order. The discount is shown at checkout before you pay.</p>
      </div>
    </div>
  );
}
