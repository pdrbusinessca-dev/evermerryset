"use client";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { logo } from "@/config/brand";
import { business, whatsapp, whatsappUrl } from "@/config/site";
import { WhatsAppIcon } from "./whatsapp-icon";

/** Topics a visitor can pick; each only adjusts the message that opens in WhatsApp. */
const topics = [
  { id: "product", label: "Product questions", text: "Hi EverMerry! I visited your website and would like some assistance with a product question." },
  { id: "delivery", label: "Delivery information", text: "Hi EverMerry! I visited your website and would like some assistance with delivery information." },
  { id: "order", label: "Track my order", text: "Hi EverMerry! I visited your website and would like some assistance tracking my order. My order number is: " },
  { id: "other", label: "Other questions", text: whatsapp.greeting },
] as const;

const GAP = 16; // px between the button and anything fixed below it

/**
 * WhatsApp support: a floating button (bottom right, every page) that opens a
 * small support panel. The panel never simulates a conversation: its button
 * opens a real WhatsApp chat with EverMerry (wa.me) with the message filled in.
 * The button rises above the cookie banner and the mobile purchase bar
 * (elements marked data-bottom-ui) so it never covers them.
 */
export function WhatsAppWidget() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<(typeof topics)[number]["id"] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Keep clear of fixed bars at the bottom of the screen.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let raf = 0;
    const place = () => {
      raf = 0;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let lift = 0;
      for (const bar of document.querySelectorAll<HTMLElement>("[data-bottom-ui]")) {
        const r = bar.getBoundingClientRect();
        // Only bars that are on screen and reach the button's column (the right-hand 96px).
        if (r.height === 0 || r.top >= vh || r.right < vw - 96) continue;
        lift = Math.max(lift, vh - r.top);
      }
      el.style.setProperty("--wa-lift", `${lift ? lift + GAP - 16 : 0}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    place();
    const mo = new MutationObserver(() => {
      schedule();
      window.setTimeout(schedule, 450); // after bars finish sliding in
    });
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // Escape closes; focus moves into the panel when it opens and back to the button when it closes.
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const message = topics.find((t) => t.id === topic)?.text ?? whatsapp.greeting;

  return (
    <div ref={wrap} className="wa-wrap font-ui" data-testid="whatsapp-widget">
      {open && (
        <div
          ref={panel}
          id={`${id}-panel`}
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${id}-title`}
          className="wa-panel flex flex-col overflow-hidden rounded-[1.5rem] border border-line/70 bg-snow shadow-[0_30px_60px_-24px_rgb(14_36_29/0.55)]"
          data-testid="whatsapp-panel"
        >
          <div className="flex items-center gap-3 bg-pine px-4 py-3.5 text-snow">
            <Image src={logo.src} alt="" width={logo.width} height={logo.height} sizes="64px" className="h-9 w-auto shrink-0" />
            <div className="min-w-0 flex-1">
              <p id={`${id}-title`} className="font-semibold leading-tight">
                EverMerry Support
              </p>
              {business.supportHours && <p className="text-[0.75rem] leading-snug text-snow/75">Support hours: {business.supportHours}</p>}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                toggle.current?.focus();
              }}
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-snow/90 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle"
              aria-label="Close support panel"
              data-autofocus
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-4.5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>

          <div className="flex flex-col gap-4 overflow-y-auto px-4 py-4">
            {/* Welcome note from EverMerry (static text; nothing here is a live conversation). */}
            <div className="max-w-[92%] rounded-[1.1rem] rounded-tl-md bg-surface px-3.5 py-3 text-[0.9375rem] leading-relaxed text-ink shadow-[0_1px_2px_rgb(14_36_29/0.08)]">
              <p>Hi there! 👋 Welcome to EverMerry.</p>
              <p className="mt-1.5">Have a question about your Christmas tree, delivery, or an order? We&apos;re happy to help!</p>
            </div>

            <fieldset>
              <legend className="text-[0.8125rem] font-medium text-muted">What can we help with?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {topics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={topic === t.id}
                    onClick={() => setTopic(topic === t.id ? null : t.id)}
                    className={`min-h-10 rounded-full border px-3.5 text-[0.875rem] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle ${
                      topic === t.id ? "border-pine bg-pine text-snow" : "border-line bg-white/70 text-pine hover:border-pine/50"
                    }`}
                    data-testid="whatsapp-topic"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <a
              href={whatsappUrl(message)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-pine px-5 font-semibold text-snow shadow-[0_10px_24px_-14px_rgb(14_36_29/0.8)] transition-[background-color,transform] duration-200 hover:bg-night-2 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle"
              data-testid="whatsapp-cta"
            >
              <WhatsAppIcon className="size-5" />
              Chat with us on WhatsApp
            </a>
            <p className="-mt-1 text-center text-[0.75rem] leading-snug text-muted">
              Opens WhatsApp with {whatsapp.display}. Your message is filled in; you can edit it before sending.
            </p>
          </div>
        </div>
      )}

      <button
        ref={toggle}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? `${id}-panel` : undefined}
        aria-label={open ? "Close WhatsApp support" : "Chat with EverMerry on WhatsApp"}
        className={`wa-button flex size-14 items-center justify-center rounded-full bg-pine text-white shadow-[0_12px_28px_-10px_rgb(14_36_29/0.7)] transition-[background-color,transform] duration-200 hover:scale-[1.05] hover:bg-night-2 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-candle ${open ? "" : "wa-pulse"}`}
        data-testid="whatsapp-button"
      >
        {open ? (
          <svg aria-hidden viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        ) : (
          <WhatsAppIcon className="size-7" />
        )}
      </button>
    </div>
  );
}
