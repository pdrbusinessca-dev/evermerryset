"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import type { DisplayReview } from "@/lib/reviews/display";
import { Stars } from "./stars";

export type ReviewPhoto = DisplayReview["photos"][number] & { review: DisplayReview; index: number; count: number };

const dateFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

/** Every photo across the reviews, in review order, each tied to its own review. */
export function photosOf(reviews: DisplayReview[]): ReviewPhoto[] {
  return reviews.flatMap((review) => review.photos.map((p, index) => ({ ...p, review, index, count: review.photos.length })));
}

/**
 * Customer photo viewer: the photo at its own proportions, beside the review
 * it belongs to (stars, date, title, full text, name). Arrow keys, on-screen
 * buttons and a horizontal swipe move between photos; Escape, the close
 * button or a click on the backdrop closes it.
 */
export function ReviewLightbox({ photos, at, onChange, onClose }: { photos: ReviewPhoto[]; at: number | null; onChange: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const open = at !== null && photos[at] !== undefined;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const n = photos.length;
  const go = (dir: 1 | -1) => at !== null && onChange((at + dir + n) % n);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const p = open ? photos[at] : null;
  const btn =
    "flex size-11 items-center justify-center rounded-full border border-white/70 bg-white/80 text-pine shadow-[0_8px_24px_-12px_rgba(14,36,29,0.45)] backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle";

  return (
    <dialog
      ref={ref}
      aria-label="Customer photo"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(60rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-[1.75rem] bg-snow p-0 font-ui text-ink shadow-[0_40px_80px_-30px_rgb(14_36_29/0.6)] backdrop:bg-night/70 backdrop:backdrop-blur-sm"
      data-testid="review-lightbox"
    >
      {p && (
        <div className="grid max-h-[calc(100dvh-1.5rem)] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div
            className="relative flex min-h-0 items-center justify-center bg-surface"
            onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
            onTouchEnd={(e) => {
              const s = touch.current;
              touch.current = null;
              if (!s) return;
              const dx = e.changedTouches[0].clientX - s.x;
              const dy = e.changedTouches[0].clientY - s.y;
              if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
            }}
          >
            <Image
              key={`${p.review.id}-${p.index}`}
              src={p.src}
              alt={p.alt}
              width={p.width}
              height={p.height}
              sizes="(min-width: 768px) 520px, 100vw"
              quality={90}
              className="h-auto max-h-[55dvh] w-auto max-w-full object-contain md:max-h-[calc(100dvh-1.5rem)]"
              data-testid="lightbox-photo"
            />
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} className={`${btn} absolute left-3 top-1/2 -translate-y-1/2`} aria-label="Previous photo">
                  <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
                </button>
                <button type="button" onClick={() => go(1)} className={`${btn} absolute right-3 top-1/2 -translate-y-1/2`} aria-label="Next photo">
                  <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </>
            )}
          </div>
          <div className="flex min-h-0 flex-col overflow-y-auto p-5 sm:p-6" data-testid="lightbox-review">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.8125rem] tabular-nums text-muted" aria-live="polite">
                Photo {at! + 1} of {n}
              </p>
              <form method="dialog">
                <button className={`${btn} size-10`} aria-label="Close">
                  <svg aria-hidden viewBox="0 0 24 24" className="size-4.5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
              </form>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <Stars value={p.review.rating} id={`lb-${p.review.id}`} />
              <time dateTime={p.review.date} className="text-[0.8125rem] text-muted">
                {dateFmt.format(new Date(p.review.date))}
              </time>
            </div>
            <p className="sr-only">Rated {p.review.rating} out of 5</p>
            {p.review.title && <h3 className="mt-3 text-[1.0625rem] font-semibold tracking-[-0.01em] text-pine">{p.review.title}</h3>}
            <p lang={p.review.lang} className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink">
              {p.review.body}
            </p>
            <p className="mt-4 text-[0.875rem] font-semibold text-ink">{p.review.author}</p>
            {p.count > 1 && (
              <p className="mt-0.5 text-[0.8125rem] text-muted">
                Photo {p.index + 1} of {p.count} from this review
              </p>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
