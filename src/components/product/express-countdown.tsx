"use client";
import { useSyncExternalStore } from "react";
import { deliveryServices as svc } from "@/config/site";
import { expressPrice } from "@/lib/delivery";

/**
 * Express cutoff countdown (owner, 14 Dec 2026 23:23). Real deadlines only, all in Toronto time:
 * - before 12:00 PM: counts down to noon; Express delivers by 8:00 PM today;
 * - at or after 12:00 PM: Express delivers by 12:00 PM tomorrow (no countdown);
 * - the last Express deliveries are on December 22, 2026 by 8:00 PM, so after 12:00 PM on Dec 22 no new
 *   Express order can be promised, and after 8:00 PM on Dec 22 the banner disappears.
 */
const SEASON_END = { y: 2026, m: 12, d: 22 };
const CUTOFF = svc.sameDay.cutoffHour; // 12

type Parts = { y: number; m: number; d: number; h: number; min: number; s: number };
const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: svc.sameDay.timeZone,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  hourCycle: "h23",
});
function torontoParts(now: Date): Parts {
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, min: p.minute, s: p.second };
}

export type CountdownState =
  | { kind: "before-noon"; left: number; lastDay: boolean }
  | { kind: "after-noon"; lastDayTomorrow: boolean }
  | { kind: "closing-today" }
  | { kind: "ended" };

export function countdownState(now: Date = new Date()): CountdownState {
  const t = torontoParts(now);
  const day = t.y * 10000 + t.m * 100 + t.d;
  const end = SEASON_END.y * 10000 + SEASON_END.m * 100 + SEASON_END.d;
  const secs = t.h * 3600 + t.min * 60 + t.s;
  if (day > end) return { kind: "ended" };
  if (secs < CUTOFF * 3600) return { kind: "before-noon", left: CUTOFF * 3600 - secs, lastDay: day === end };
  if (day < end) return { kind: "after-noon", lastDayTomorrow: day === end - 1 };
  return secs < 20 * 3600 ? { kind: "closing-today" } : { kind: "ended" };
}

// One shared 1-second clock; the server renders nothing (time is only known in the browser).
function subscribe(cb: () => void) {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}
const nowSecond = () => Math.floor(Date.now() / 1000);
const serverSnapshot = () => 0;

const two = (n: number) => String(n).padStart(2, "0");

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <span className="flex min-w-[3.25rem] flex-col items-center rounded-xl bg-white/10 px-2 py-1.5 ring-1 ring-candle/35">
      <span className="text-[1.625rem] font-semibold leading-none tracking-[-0.02em] tabular-nums text-snow">{two(value)}</span>
      <span className="mt-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-snow/70">{label}</span>
    </span>
  );
}

export function ExpressCountdown() {
  const second = useSyncExternalStore(subscribe, nowSecond, serverSnapshot);
  if (!second) return <div aria-hidden className="min-h-[8.5rem]" />;
  const state = countdownState(new Date(second * 1000));
  if (state.kind === "ended") return null;

  const footer = (
    <p className="mt-3 border-t border-snow/15 pt-2.5 text-[0.8125rem] leading-snug text-snow/80">
      Express deliveries run every day, Sundays included. <span className="font-semibold text-candle">Last Express delivery: December 22 by 8:00 PM.</span>
    </p>
  );

  return (
    <section
      aria-label="Express delivery cutoff"
      data-testid="express-countdown"
      data-state={state.kind}
      className="rounded-2xl bg-pine px-4 py-4 text-snow shadow-[0_14px_30px_-18px_rgb(14_36_29/0.7)] sm:px-5"
    >
      {state.kind === "before-noon" && (
        <>
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-candle">
            {state.lastDay ? "Last day for Express delivery" : "Great news: same-day delivery is open"}
          </p>
          <p className="mt-1 text-[1.0625rem] font-semibold leading-snug">
            Order before 12:00 PM and get your tree <span className="text-candle">today by 8:00 PM</span>.
          </p>
          <p className="sr-only">
            Time left: {Math.floor(state.left / 3600)} hours {Math.floor((state.left % 3600) / 60)} minutes.
          </p>
          <div className="mt-3 flex items-center gap-2" aria-hidden data-testid="countdown-clock">
            <Unit value={Math.floor(state.left / 3600)} label="hrs" />
            <span className="text-xl font-semibold text-candle">:</span>
            <Unit value={Math.floor((state.left % 3600) / 60)} label="min" />
            <span className="text-xl font-semibold text-candle">:</span>
            <Unit value={state.left % 60} label="sec" />
          </div>
          <p className="mt-2.5 text-[0.875rem] leading-snug text-snow/85">
            Choose <strong className="font-semibold text-snow">Express Local Delivery ({expressPrice})</strong> at checkout. Times are Toronto time.
          </p>
          {footer}
        </>
      )}
      {state.kind === "after-noon" && (
        <>
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-candle">
            {state.lastDayTomorrow ? "Tomorrow is the last Express day" : "Still time for Christmas"}
          </p>
          <p className="mt-1 text-[1.0625rem] font-semibold leading-snug">
            It&apos;s past 12:00 PM in Toronto. Order now and get your tree <span className="text-candle">tomorrow by 12:00 PM</span>.
          </p>
          <p className="mt-2 text-[0.875rem] leading-snug text-snow/85">
            Choose <strong className="font-semibold text-snow">Express Local Delivery ({expressPrice})</strong> at checkout.
          </p>
          {footer}
        </>
      )}
      {state.kind === "closing-today" && (
        <>
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-candle">Express delivery has closed</p>
          <p className="mt-1 text-[1.0625rem] font-semibold leading-snug">
            Our last Express deliveries go out today by 8:00 PM. FREE Standard Delivery is still available.
          </p>
        </>
      )}
    </section>
  );
}
