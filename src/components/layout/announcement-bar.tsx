"use client";
import { useEffect, useRef, useState } from "react";

/**
 * The only three announcements (owner's brief, 13 Dec 2026). Delivery wording stays within the
 * published policy: same-day only in eligible Toronto areas, fast delivery elsewhere.
 */
export const ANNOUNCEMENTS = [
  "BEST CHRISTMAS TREE DEALS IN TORONTO",
  "FAST DELIVERY ACROSS TORONTO & GTA",
  "SAME-DAY EXPRESS AVAILABLE IN ELIGIBLE TORONTO AREAS",
] as const;

/** Glide speed in px per second: calm enough to read every word as it passes. */
const SPEED = 34;
/** Reduced motion: one message at a time, changed without movement. */
const ROTATE_MS = 6000;

function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`ann-star ${className}`}>
      <path d="M8 0c.5 4.2 1.9 6.9 8 8-6.1 1.1-7.5 3.8-8 8-.5-4.2-1.9-6.9-8-8 6.1-1.1 7.5-3.8 8-8z" />
    </svg>
  );
}

/** One pass of the three messages, each followed by a separator, so copies join seamlessly. */
function Sequence() {
  return (
    <>
      {ANNOUNCEMENTS.map((text) => (
        <li key={text} className="ann-item">
          <span className="ann-text">{text}</span>
          <Sparkle />
        </li>
      ))}
    </>
  );
}

/**
 * Christmas announcement bar in the site's glass language: a frosted glass capsule on deep
 * forest, with slow burgundy and champagne light drifting behind it, a soft sheen, a few gold
 * sparkles, and the three messages gliding past.
 * - Motion is CSS only (transform and opacity, on the compositor). The glide's duration is set
 *   from the measured width so the speed is the same on every screen.
 * - The moving copy is hidden from assistive technology; a plain list carries the three messages once.
 * - Pauses on hover, on keyboard focus, and with the pause button (WCAG 2.2.2).
 * - Reduced motion: no glide, drift, sheen or twinkle; one message at a time, swapped every 6 s.
 * - Fixed height from the first render, so nothing below it shifts.
 */
export function AnnouncementBar() {
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const halfRef = useRef<HTMLDivElement>(null);

  // Constant speed: duration = width of one half of the loop / SPEED.
  useEffect(() => {
    const bar = barRef.current;
    const half = halfRef.current;
    if (!bar || !half) return;
    const set = () => bar.style.setProperty("--ann-duration", `${Math.max(20, half.offsetWidth / SPEED).toFixed(1)}s`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(half);
    return () => ro.disconnect();
  }, []);

  // Reduced motion only: step through the messages (no movement).
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;
    const start = () => {
      window.clearInterval(timer);
      if (mq.matches && !paused) timer = window.setInterval(() => setActive((i) => (i + 1) % ANNOUNCEMENTS.length), ROTATE_MS);
    };
    start();
    mq.addEventListener("change", start);
    return () => {
      window.clearInterval(timer);
      mq.removeEventListener("change", start);
    };
  }, [paused]);

  return (
    <div ref={barRef} className="ann" data-paused={paused ? "true" : "false"} role="region" aria-label="Announcements" data-testid="announcement-bar">
      <div aria-hidden className="ann-aurora">
        <span className="ann-glow ann-glow-burgundy" />
        <span className="ann-glow ann-glow-gold" />
        <span className="ann-dust" style={{ left: "7%", top: "28%", animationDelay: "0s" }} />
        <span className="ann-dust" style={{ left: "23%", top: "70%", animationDelay: "-2.2s" }} />
        <span className="ann-dust" style={{ left: "46%", top: "22%", animationDelay: "-4.1s" }} />
        <span className="ann-dust" style={{ left: "68%", top: "74%", animationDelay: "-1.3s" }} />
        <span className="ann-dust" style={{ left: "88%", top: "30%", animationDelay: "-3.4s" }} />
      </div>

      <div className="ann-glass">
        <span aria-hidden className="ann-sheen" />

        {/* For assistive technology: the three messages, once. */}
        <ul className="sr-only">
          {ANNOUNCEMENTS.map((t) => (
            <li key={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</li>
          ))}
        </ul>

        {/* Gliding loop: two identical halves; the track moves by exactly one half, then repeats. */}
        <div aria-hidden className="ann-viewport ann-marquee">
          <div className="ann-track" data-testid="announcement-track">
            <div ref={halfRef} className="ann-half">
              <ul className="ann-seq">
                <Sequence />
              </ul>
              <ul className="ann-seq">
                <Sequence />
              </ul>
            </div>
            <div className="ann-half">
              <ul className="ann-seq">
                <Sequence />
              </ul>
              <ul className="ann-seq">
                <Sequence />
              </ul>
            </div>
          </div>
        </div>

        {/* Reduced motion: one message at a time. */}
        <div aria-hidden className="ann-viewport ann-rotator" data-testid="announcement-rotator">
          {ANNOUNCEMENTS.map((t, i) => (
            <p key={t} className="ann-slide" data-active={i === active ? "true" : "false"}>
              <Sparkle className="ann-star-lead" />
              <span className="ann-text">{t}</span>
            </p>
          ))}
        </div>

        <button
          type="button"
          className="ann-toggle"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play announcements" : "Pause announcements"}
          data-testid="announcement-toggle"
        >
          {paused ? (
            <svg viewBox="0 0 12 12" aria-hidden>
              <path d="M3.5 2.2v7.6L9.8 6z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 12 12" aria-hidden>
              <rect x="3" y="2.4" width="2" height="7.2" rx=".9" fill="currentColor" />
              <rect x="7" y="2.4" width="2" height="7.2" rx=".9" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
