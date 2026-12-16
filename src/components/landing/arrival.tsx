"use client";
import { m, useMotionValue, useScroll, useTransform, type MotionValue } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { DeliveryVanArt } from "@/components/ui/delivery-van";

/** Truck size on screen (px). Kept small so it never dominates the timeline. */
const TRUCK_W = 58;
const TRUCK_H = 36;

/**
 * Small side-view delivery van (original drawing, inspired by Canadian postal
 * vans): white body, red roof trim and side band, champagne-gold pinstripe and
 * EverMerry star. No postal logo or wording. Wheels turn with the scroll.
 */
function Truck({ spin }: { spin: MotionValue<number> }) {
  const wheel = (cx: number) => (
    <m.g style={{ rotate: spin, transformBox: "fill-box", transformOrigin: "center" }}>
      <circle cx={cx} cy="30" r="5" fill="#1f2a26" />
      <circle cx={cx} cy="30" r="2.3" fill="#e8ebe7" />
      <rect x={cx - 0.5} y="25.6" width="1" height="2.6" rx="0.5" fill="#e8ebe7" />
    </m.g>
  );
  return <DeliveryVanArt width={TRUCK_W} height={TRUCK_H} wheel={wheel} />;
}

function Step({ title, children, reached }: { title: string; children: ReactNode; reached: MotionValue<number> }) {
  const color = useTransform(reached, [0, 1], ["#c9d6cf", "#011e0a"]);
  return (
    <li className="relative pl-14 md:pl-0 md:pt-16">
      {/* Stage marker: a small dot on the line that fills as the van reaches it. */}
      <span aria-hidden className="absolute left-[14px] top-[14px] flex size-3.5 items-center justify-center rounded-full border-[1.5px] border-pine bg-snow md:left-[14px]">
        <m.span className="size-1.5 rounded-full" style={{ backgroundColor: color, scale: reached }} />
      </span>
      <h3 className="type-h3">{title}</h3>
      <div className="mt-2 max-w-[38ch] text-[0.9375rem] leading-relaxed text-muted">{children}</div>
    </li>
  );
}

/**
 * Scroll moment 2: a three-step sequence. The connecting line draws as the
 * visitor scrolls (unchanged), and a small delivery van rides at the line's
 * drawn tip, so it moves only with the scroll and reverses when scrolling up.
 * Desktop: horizontal; mobile: the same vertical line as before.
 * Reduced motion: the line is drawn, the van is parked at the last stage.
 */
export function Arrival({ steps }: { steps: { title: string; body: ReactNode }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.55"] });
  const reduce = usePrefersReducedMotion();
  const done = useMotionValue(1);
  const progress = reduce ? done : scrollYProgress;

  // Track geometry, measured: line length on each axis, and where each stage dot sits along it (0–1).
  const lenX = useMotionValue(0);
  const lenY = useMotionValue(0);
  const stopsX = useMotionValue<number[]>([0, 0.5, 1]);
  const stopsY = useMotionValue<number[]>([0, 0.5, 1]);
  useLayoutEffect(() => {
    const ol = ref.current;
    if (!ol) return;
    const measure = () => {
      const lis = [...ol.querySelectorAll<HTMLLIElement>(":scope > li")];
      const w = ol.clientWidth - 40; // line runs from 20px to width − 20px
      const h = ol.clientHeight - 40;
      lenX.set(Math.max(0, w));
      lenY.set(Math.max(0, h));
      stopsX.set(lis.map((li) => (w > 0 ? (li.offsetLeft + 21 - 20) / w : 0)));
      stopsY.set(lis.map((li) => (h > 0 ? (li.offsetTop + 21 - 20) / h : 0)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ol);
    return () => ro.disconnect();
  }, [lenX, lenY, stopsX, stopsY]);

  const x = useTransform([progress, lenX], ([v, l]: number[]) => v * l);
  const y = useTransform([progress, lenY], ([v, l]: number[]) => v * l);
  const spin = useTransform(progress, (v) => v * 900);
  // A stage is "reached" when the van's position passes its dot (desktop and mobile measured separately).
  const wide = useMotionValue(0);
  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 48rem)");
    const on = () => wide.set(mq.matches ? 1 : 0);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [wide]);
  const reachedAt = (i: number) => ([v, sx, sy, w]: [number, number[], number[], number]) => {
    const at = (w ? sx : sy)[i] ?? 0;
    return Math.min(1, Math.max(0, (v - at + 0.03) / 0.03));
  };
  const r0 = useTransform([progress, stopsX, stopsY, wide] as MotionValue[], reachedAt(0) as (v: unknown[]) => number);
  const r1 = useTransform([progress, stopsX, stopsY, wide] as MotionValue[], reachedAt(1) as (v: unknown[]) => number);
  const r2 = useTransform([progress, stopsX, stopsY, wide] as MotionValue[], reachedAt(2) as (v: unknown[]) => number);
  const reached = [r0, r1, r2];

  return (
    <section id="arrival" aria-labelledby="arrival-title" className="scroll-mt-16 border-t border-line/70 bg-snow py-16 sm:py-24">
      <div className="mx-auto max-w-(--container-site) px-5 sm:px-8">
        <h2 id="arrival-title" className="type-h2 max-w-[20ch]">
          How your tree arrives
        </h2>
        <ol ref={ref} className="relative mt-14 grid gap-12 md:mt-16 md:grid-cols-3 md:gap-10" data-testid="arrival-timeline">
          {/* The scroll-drawn line (unchanged behaviour). */}
          <span aria-hidden className="absolute left-5 top-5 bottom-5 w-0.5 bg-line md:hidden" />
          <m.span aria-hidden className="absolute left-5 top-5 bottom-5 w-0.5 origin-top bg-pine md:hidden" style={{ scaleY: progress }} />
          <span aria-hidden className="absolute left-5 right-5 top-5 hidden h-0.5 bg-line md:block" />
          <m.span aria-hidden className="absolute left-5 right-5 top-5 hidden h-0.5 origin-left bg-pine md:block" style={{ scaleX: progress }} />

          {/* The van rides the line's tip. Desktop: along the horizontal line, sitting on it. */}
          <m.div aria-hidden className="pointer-events-none absolute left-5 top-5 z-10 hidden md:block" style={{ x }} data-testid="arrival-truck">
            <div className="truck-float absolute bottom-[-1px]" style={{ left: -TRUCK_W / 2 }}>
              <Truck spin={spin} />
            </div>
          </m.div>
          {/* Mobile: down the vertical line, nose first. */}
          <m.div aria-hidden className="pointer-events-none absolute left-5 top-5 z-10 md:hidden" style={{ y }} data-testid="arrival-truck-mobile">
            <div className="absolute" style={{ left: 1 - TRUCK_W / 2, top: -TRUCK_H / 2, transform: "rotate(90deg)" }}>
              <div className="truck-float">
                <Truck spin={spin} />
              </div>
            </div>
          </m.div>

          {steps.map((s, i) => (
            <Step key={s.title} title={s.title} reached={reached[i]}>
              {s.body}
            </Step>
          ))}
        </ol>
      </div>
    </section>
  );
}
