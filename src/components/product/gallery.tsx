"use client";
import Image from "next/image";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProductImage } from "@/lib/commerce/types";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { productVideo } from "@/config/product-video";
import { GalleryVideo, VideoThumb, type GalleryVideoHandle } from "./gallery-video";

type Item = { kind: "image"; img: ProductImage } | { kind: "video" };

/**
 * Product gallery.
 * - One scroll-snap track: native swipe on touch, arrows and thumbnails on desktop.
 * - Square frame matching the 1:1 sources, object-contain, so the whole tree
 *   (top and stand) is always visible and nothing shifts while loading.
 * - First image eager, the rest lazy. Full-screen viewer with keyboard support.
 * - The owner's product video is one more slide (src/config/product-video.ts):
 *   poster only until played, its own glass controls and fullscreen. The photo
 *   viewer skips it.
 */
export function Gallery({ images, title }: { images: ProductImage[]; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const thumbs = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [viewing, setViewing] = useState(false);
  /** Target of a click/arrow/keyboard move: swipe tracking waits until the track gets there. */
  const pending = useRef<number | null>(null);
  const pendingTimer = useRef<number>(0);
  const indexRef = useRef(0);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);
  const reduce = usePrefersReducedMotion();
  const videoRef = useRef<GalleryVideoHandle>(null);
  const photoItems: Item[] = images.map((img) => ({ kind: "image", img }));
  const videoIndex = images.length ? Math.min(productVideo.position, images.length) : -1;
  const items: Item[] = videoIndex < 0 ? photoItems : [...photoItems.slice(0, videoIndex), { kind: "video" }, ...photoItems.slice(videoIndex)];
  const count = items.length;

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el) return;
      const next = (i + count) % count;
      pending.current = next;
      window.clearTimeout(pendingTimer.current);
      pendingTimer.current = window.setTimeout(() => (pending.current = null), 900);
      // Neighbours glide; longer jumps switch straight to the target with a soft
      // fade, instead of racing every photo in between past the customer.
      const far = Math.abs(next - indexRef.current) > 1;
      el.scrollTo({ left: next * el.clientWidth, behavior: reduce || far ? "auto" : "smooth" });
      if (far && !reduce) el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" });
      setIndex(next);
    },
    [count, reduce],
  );

  /** Photo viewer navigation: same index, but steps over the video slide. */
  const goPhoto = useCallback(
    (dir: 1 | -1) => {
      let next = (index + dir + count) % count;
      if (next === videoIndex) next = (next + dir + count) % count;
      go(next);
    },
    [index, count, videoIndex, go],
  );

  // Keep the index in sync with swipes.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const at = Math.round(el.scrollLeft / el.clientWidth);
        // While a selected slide is scrolling into place, don't flash the slides it passes.
        if (pending.current !== null) {
          if (at !== pending.current) return;
          pending.current = null;
        }
        setIndex(at);
      });
    };
    // A resize (rotation, window width) must never leave the track between two slides.
    const ro = new ResizeObserver(() => el.scrollTo({ left: indexRef.current * el.clientWidth, behavior: "auto" }));
    ro.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(pendingTimer.current);
    };
  }, []);

  // Keep the selected thumbnail visible when the strip scrolls (phones).
  useEffect(() => {
    const list = thumbs.current;
    const item = list?.children[index] as HTMLElement | undefined;
    if (!list || !item || list.scrollWidth <= list.clientWidth) return;
    const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
  }, [index, reduce]);

  useEffect(() => {
    if (!viewing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goPhoto(1);
      if (e.key === "ArrowLeft") goPhoto(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewing, goPhoto]);

  const open = () => {
    viewer.current?.showModal();
    setViewing(true);
  };

  if (images.length === 0) return null;
  const at = items[Math.min(index, count - 1)];
  const onVideo = at.kind === "video";
  const current = at.kind === "image" ? at.img : images[0];
  const glass = "border border-white/70 bg-white/70 text-pine shadow-[0_8px_24px_-12px_rgba(14,36,29,0.45)] backdrop-blur-md";
  const arrow = `absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full ${glass} transition-[background-color,transform] duration-200 hover:bg-white/90 active:scale-95 md:flex`;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <section aria-roledescription="carousel" aria-label={`${title} images`} className="relative -mx-5 sm:mx-0">
        <div
          ref={track}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-surface [scrollbar-width:none] sm:rounded-[1.25rem] sm:shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_18px_40px_-28px_rgba(14,36,29,0.35)] [&::-webkit-scrollbar]:hidden"
          tabIndex={0}
          aria-label="Swipe or use the arrow keys to browse images"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              go(index + 1);
            }
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              go(index - 1);
            }
          }}
        >
          {items.map((it, i) => (
            <div
              key={it.kind === "image" ? it.img.src : "video"}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}${it.kind === "video" ? ", product video" : ""}`}
              className="relative aspect-square w-full shrink-0 snap-center"
            >
              {it.kind === "video" ? (
                <GalleryVideo ref={videoRef} video={productVideo} active={index === i} onBackToPhotos={() => go(0)} />
              ) : (
              <Image
                src={it.img.src}
                alt={it.img.alt}
                fill
                sizes="(min-width: 1280px) 720px, (min-width: 1024px) 56vw, 100vw"
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                quality={85}
                className="object-contain mix-blend-multiply"
                draggable={false}
              />
              )}
            </div>
          ))}
        </div>

        <button type="button" onClick={() => go(index - 1)} className={`${arrow} left-3`} aria-label="Previous image">
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button type="button" onClick={() => go(index + 1)} className={`${arrow} right-3`} aria-label="Next image">
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        {!onVideo && (
        <p className={`absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${glass}`} aria-live="polite">
          {index + 1} / {count}
        </p>
        )}
        {/* The video has its own fullscreen control; the photo viewer is for photos. */}
        {!onVideo && (
        <button
          type="button"
          onClick={open}
          className={`absolute bottom-2 right-2 flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors hover:bg-white/90 ${glass}`}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-3.5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
          View full screen
        </button>
        )}
      </section>

      {/* Thumbnails: fixed size, pearl surfaces, one shared selection outline that glides between them. */}
      <LayoutGroup id="gallery-thumbs">
        <ul
          ref={thumbs}
          className="-mx-5 flex snap-x gap-2 overflow-x-auto scroll-px-5 px-5 py-1.5 [scrollbar-width:none] sm:mx-0 sm:gap-2.5 sm:px-1 [&::-webkit-scrollbar]:hidden"
          aria-label="Choose an image or the video"
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            const next = (index + (e.key === "ArrowRight" ? 1 : -1) + count) % count;
            go(next);
            (thumbs.current?.children[next]?.querySelector("button") as HTMLButtonElement | null)?.focus();
          }}
        >
          {items.map((it, i) => {
            const active = i === index;
            return (
              <li key={it.kind === "image" ? it.img.src : "video"} className="relative shrink-0 snap-start">
                {active && (
                  <m.span
                    layoutId="thumb-selection"
                    aria-hidden
                    data-testid="thumb-selection"
                    className="pointer-events-none absolute -inset-[3px] z-0 rounded-[calc(0.75rem+3px)] border-[1.5px] border-pine bg-surface shadow-[0_10px_22px_-12px_rgba(29,74,58,0.6)]"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 42, mass: 0.7 }}
                  />
                )}
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={it.kind === "video" ? "Show the product video" : `Show image ${i + 1} of ${count}`}
                  aria-current={active}
                  tabIndex={active ? 0 : -1}
                  data-thumb={it.kind}
                  className={`group relative z-10 block size-16 overflow-hidden rounded-xl border bg-surface transition-[opacity,border-color,box-shadow] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-candle sm:size-[5.25rem] ${
                    active
                      ? "border-transparent opacity-100"
                      : "border-line/60 opacity-75 shadow-[0_1px_2px_rgba(14,36,29,0.06)] hover:border-line hover:opacity-100"
                  }`}
                >
                  <span className="absolute inset-0 transition-transform duration-300 ease-out group-hover:scale-[1.04]">
                    {it.kind === "video" ? (
                      <VideoThumb video={productVideo} />
                    ) : (
                      <Image src={it.img.src} alt="" fill sizes="(min-width: 640px) 84px, 64px" className="object-contain mix-blend-multiply" />
                    )}
                  </span>
                  {/* Champagne-gold hairline inside the selected thumbnail. */}
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgb(231_178_78/0.85)] transition-opacity duration-300 ${active ? "opacity-100" : "opacity-0"}`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </LayoutGroup>

      <dialog
        ref={viewer}
        aria-label={`${title}: full screen images`}
        onClose={() => setViewing(false)}
        onClick={(e) => e.target === viewer.current && viewer.current?.close()}
        className="m-auto h-dvh max-h-none w-screen max-w-none bg-night/95 p-0 text-snow backdrop:bg-night/80"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-3">
            <p className="text-sm tabular-nums" aria-live="polite">
              {index + 1} / {count}
            </p>
            <form method="dialog">
              <button className="min-h-11 rounded-(--radius-control) px-4 text-sm font-semibold hover:bg-snow/10">Close</button>
            </form>
          </div>
          <div className="relative flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={current.src} className="absolute inset-0 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <div className="relative mx-auto h-full max-w-[800px] overflow-hidden rounded-(--radius-media) bg-paper">
                  <Image src={current.src} alt={current.alt} fill sizes="(min-width: 800px) 800px, 100vw" quality={90} className="object-contain" />
                </div>
              </m.div>
            </AnimatePresence>
          </div>
          <div className="flex justify-center gap-3 px-4 py-4">
            <button type="button" onClick={() => goPhoto(-1)} className="min-h-11 rounded-(--radius-control) border border-snow/40 px-5 text-sm font-semibold hover:bg-snow/10">
              Previous
            </button>
            <button type="button" onClick={() => goPhoto(1)} className="min-h-11 rounded-(--radius-control) border border-snow/40 px-5 text-sm font-semibold hover:bg-snow/10">
              Next
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
