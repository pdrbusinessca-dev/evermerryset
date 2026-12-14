"use client";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import type { DisplayReview } from "@/lib/reviews/display";
import { summarizeDisplay } from "@/lib/reviews/display";
import Image from "next/image";
import { Stars } from "./stars";
import { ReviewLightbox, photosOf } from "./review-lightbox";

const dateFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const PAGE = 6;
type Filter = "all" | 1 | 2 | 3 | 4 | 5;

/**
 * "Customer Reviews". Shows only genuine reviews: EverMerry's own, plus any
 * third-party source that EverMerry has written permission to republish
 * (each such card says where it was first published). Average, count and
 * distribution are computed from the reviews shown. Empty state otherwise.
 */
export function CustomerReviews({ reviews }: { reviews: DisplayReview[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  const summary = summarizeDisplay(reviews);
  const photos = photosOf(reviews);
  const [photoAt, setPhotoAt] = useState<number | null>(null);
  const openPhoto = (reviewId: string, index: number) => setPhotoAt(photos.findIndex((p) => p.review.id === reviewId && p.index === index));
  const list = filter === "all" ? reviews : reviews.filter((r) => r.rating === filter);
  // Platforms named by attribution; plain text, never a link to a supplier's page.
  const external = reviews.filter((r) => r.source);
  const platforms = [...new Set(external.flatMap((r) => (r.source?.platform ? [r.source.platform] : [])))];

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-20 bg-snow pb-16 pt-12 font-ui sm:pb-24 sm:pt-16">
      <div className="mx-auto max-w-(--container-site) px-5 sm:px-8">
        <h2 id="reviews-title" className="text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.025em] text-pine sm:text-[2rem] lg:text-[2.25rem]">
          Customer Reviews
        </h2>
        {reviews.length > 0 && <p className="mt-2 text-[1.0625rem] text-muted">Real feedback on our Christmas trees.</p>}

        {!summary ? (
          <div
            className="glass mt-6 flex flex-col items-center gap-3 rounded-[1.75rem] px-6 py-10 text-center [--glass-light-fill:rgb(255_253_247/0.72)] sm:py-12"
            data-testid="reviews-empty"
          >
            {/* A quiet ornament mark, not a rating: no stars are shown without real ratings. */}
            <svg aria-hidden viewBox="0 0 40 40" className="size-10 text-candle">
              <path d="M20 4v6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="20" cy="24" r="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10 21c6 3 14 3 20 0" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
              <rect x="16.5" y="9" width="7" height="4" rx="1.2" fill="currentColor" />
            </svg>
            <p className="text-lg font-semibold tracking-[-0.012em] text-pine">No reviews yet</p>
            <p className="max-w-[44ch] text-[0.9375rem] leading-relaxed text-muted">
              Customer experiences will appear here as EverMerry customers share their feedback.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,18rem)_1fr] md:items-start md:gap-8">
              {/* Summary */}
              <div className="glass rounded-[1.75rem] p-5 [--glass-light-fill:rgb(255_253_247/0.78)]" data-testid="reviews-summary">
                <div className="flex items-end gap-3">
                  <span className="text-[2.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-pine">{summary.average.toFixed(1)}</span>
                  <div className="pb-1">
                    <Stars value={summary.average} size={18} id="sum-stars" />
                    <p className="mt-1 text-[0.8125rem] text-muted">
                      {summary.count} {summary.count === 1 ? "review" : "reviews"}
                    </p>
                  </div>
                </div>
                <ul className="mt-3 flex flex-col" aria-label="Rating distribution">
                  {([5, 4, 3, 2, 1] as const).map((n) => {
                    const c = summary.distribution[n];
                    return (
                      <li key={n}>
                        <button
                          type="button"
                          onClick={() => {
                            setFilter(filter === n ? "all" : n);
                            setShown(PAGE);
                          }}
                          disabled={c === 0}
                          aria-pressed={filter === n}
                          aria-label={`${n} stars: ${c} ${c === 1 ? "review" : "reviews"}${c ? ", show only these" : ""}`}
                          className={`grid min-h-11 w-full grid-cols-[2.25rem_1fr_1.5rem] items-center gap-2 rounded-lg px-1 text-[0.8125rem] tabular-nums transition-colors disabled:cursor-default disabled:opacity-50 ${
                            filter === n ? "bg-pine/8 text-pine" : "text-ink enabled:hover:bg-pine/5"
                          }`}
                        >
                          <span className="text-left font-medium">{n} ★</span>
                          <span className="h-1.5 overflow-hidden rounded-full bg-line/70">
                            <span className="block h-full rounded-full bg-candle" style={{ width: `${(c / summary.count) * 100}%` }} />
                          </span>
                          <span className="text-right text-muted">{c}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {external.length > 0 && (
                  <p className="mt-4 border-t border-line/70 pt-3 text-[0.875rem] leading-snug text-muted" data-testid="reviews-attribution">
                    {platforms.length > 0 ? (
                      <>
                        Reviews of the Standard 6 ft tree, first published on{" "}
                        <span className="font-medium text-ink">{platforms.join(", ")}</span>, shown with permission.
                      </>
                    ) : (
                      <>Reviews of the Standard 6 ft tree first published elsewhere, shared with permission.</>
                    )}{" "}
                    Delivery comments describe another seller&apos;s service, not EverMerry&apos;s.
                  </p>
                )}
              </div>

              {/* Cards */}
              <div>
                {photos.length > 0 && (
                  <section aria-labelledby="review-photos-title" className="mb-5" data-testid="review-photos">
                    <h3 id="review-photos-title" className="text-[0.9375rem] font-semibold text-pine">
                      Customer photos <span className="font-normal text-muted">({photos.length})</span>
                    </h3>
                    <ul className="-mx-5 mt-2.5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
                      {photos.map((ph, i) => (
                        <li key={`${ph.review.id}-${ph.index}`} className="shrink-0 snap-start">
                          <button
                            type="button"
                            onClick={() => setPhotoAt(i)}
                            className="group relative block size-24 overflow-hidden rounded-[1rem] border border-line/60 bg-surface shadow-[0_1px_2px_rgb(14_36_29/0.06)] transition-[box-shadow,border-color] duration-300 hover:border-candle/70 hover:shadow-[0_10px_22px_-14px_rgb(14_36_29/0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle sm:aspect-square sm:size-auto sm:w-full"
                            aria-label={`Open ${ph.alt.charAt(0).toLowerCase()}${ph.alt.slice(1)}`}
                            data-testid="review-photo-tile"
                          >
                            <Image src={ph.src} alt="" fill sizes="(min-width: 640px) 120px, 96px" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {filter !== "all" && (
                  <p className="mb-3 flex items-center gap-2 text-[0.875rem] text-ink" aria-live="polite">
                    Showing {list.length} {filter}-star {list.length === 1 ? "review" : "reviews"}
                    <button type="button" onClick={() => setFilter("all")} className="font-medium text-pine underline decoration-candle underline-offset-4">
                      Show all
                    </button>
                  </p>
                )}
                <ul className="grid gap-3 sm:grid-cols-2" aria-label="Customer reviews" data-testid="reviews-list">
                  <AnimatePresence initial={false}>
                    {list.slice(0, shown).map((r) => (
                      <m.li
                        key={r.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="glass flex flex-col rounded-[1.35rem] p-4 [--glass-light-fill:rgb(255_253_247/0.8)] sm:p-5"
                      >
                        <article aria-label={`Review by ${r.author}`} lang={r.lang} className="flex h-full flex-col">
                          <div className="flex items-center justify-between gap-3">
                            <Stars value={r.rating} id={`r-${r.id}`} />
                            <time dateTime={r.date} className="text-[0.8125rem] text-muted">
                              {dateFmt.format(new Date(r.date))}
                            </time>
                          </div>
                          <p className="sr-only">Rated {r.rating} out of 5</p>
                          {r.title && <h3 className="mt-3 text-[1rem] font-semibold tracking-[-0.01em] text-pine">{r.title}</h3>}
                          <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink">{r.body}</p>
                          {r.photos.length > 0 && (
                            <ul className="mt-3 flex gap-2" aria-label="Photos from this review" data-testid="review-card-photos">
                              {r.photos.map((ph, i) => (
                                <li key={i}>
                                  <button
                                    type="button"
                                    onClick={() => openPhoto(r.id, i)}
                                    className="relative block size-16 overflow-hidden rounded-xl border border-line/60 bg-surface transition-[border-color] hover:border-candle/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle"
                                    aria-label={`Open ${ph.alt.charAt(0).toLowerCase()}${ph.alt.slice(1)}`}
                                  >
                                    <Image src={ph.src} alt="" fill sizes="64px" className="object-cover" />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-auto pt-4">
                            <p className="flex flex-wrap items-center gap-x-2 text-[0.875rem]">
                              <span className="font-semibold text-ink">{r.author}</span>
                              {r.verifiedPurchase && <span className="text-[0.8125rem] font-medium text-pine">· Verified purchase</span>}
                            </p>
                            {r.source?.platform && (
                              <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted" data-testid="review-source">
                                Originally published on {r.source.platform}
                              </p>
                            )}
                          </div>
                        </article>
                      </m.li>
                    ))}
                  </AnimatePresence>
                </ul>
                {list.length > shown && (
                  <button
                    type="button"
                    onClick={() => setShown((s) => s + PAGE)}
                    className="glass glass-hover glass-press mx-auto mt-5 flex min-h-11 items-center rounded-full px-6 text-[0.9375rem] font-semibold text-pine"
                    data-testid="reviews-more"
                  >
                    Show more reviews ({list.length - shown} more)
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
      <ReviewLightbox photos={photos} at={photoAt} onChange={setPhotoAt} onClose={() => setPhotoAt(null)} />
    </section>
  );
}
