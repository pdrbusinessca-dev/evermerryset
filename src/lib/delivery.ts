import { deliveryServices, site } from "@/config/site";

/**
 * Delivery wording, derived from the one policy in src/config/site.ts.
 * Every customer-facing delivery sentence is built here so pages can't drift.
 */
export type DeliveryRegion = (typeof site.delivery)[number];
const sd = deliveryServices.sameDay;

export const deliveryFor = (region: string) => site.delivery.find((d) => d.region === region) ?? null;
export const toronto = deliveryFor("Toronto");
export const outside = deliveryFor("Outside Toronto");

/** Hour (0–23) in Toronto, whatever the visitor's device time zone is. */
export function torontoHour(now: Date = new Date()): number {
  const h = new Intl.DateTimeFormat("en-CA", { timeZone: sd.timeZone, hour: "numeric", hourCycle: "h23" }).format(now);
  return Number(h) % 24;
}
/** True before the same-day cutoff (12:00 PM Toronto time); false at or after it. */
export const beforeSameDayCutoff = (now: Date = new Date()) => torontoHour(now) < sd.cutoffHour;

const std = deliveryServices.standard;
/** "1–3 business days" */
export const standardWindow = `${std.minDays}–${std.maxDays} business days`;
/** The one same-day promise, always with its conditions. */
/** Express Local Delivery charge, CAD before tax (owner, 14 Dec 2026 16:52). Must match the Shopify Local Delivery rate. */
export const expressPrice = "$12.00";
export const sameDayPromise = `Express Local Delivery (${expressPrice}): order before ${sd.cutoffLabel} (Toronto time) for delivery by ${sd.deliverByLabel} the same day. Eligible local delivery areas only, subject to operational availability`;
/**
 * What applies at or after the cutoff (owner, 14 Dec 2026 15:17): Express Local Delivery stays available all day;
 * orders at or after 12:00 PM (Toronto time) are delivered by 12:00 PM the following day. Free Standard remains available.
 * No separate calendar-day promise is made.
 */
/** Express delivery runs every day, Sundays included, through 22 Dec 2026 (owner, 14 Dec 2026 15:37). */
export const expressSeason = "Express delivery runs every day, including Sundays, through December 22, 2026";
export const afterCutoff = () =>
  `Ordering at or after ${sd.cutoffLabel} (Toronto time)? Your Express delivery arrives by 12:00 PM the following day. ${expressSeason}`;

/** Short figure for estimate cards. */
export function estimateFigure(d: DeliveryRegion): string {
  return d.sameDay ? "Express Same-Day available" : standardWindow;
}
/** The line under the figure. */
export function estimateDetail(d: DeliveryRegion): string {
  return d.sameDay
    ? `${sameDayPromise}. ${afterCutoff()}.`
    : "Standard Delivery. Same-day delivery is not offered here.";
}
/** One sentence per region, for FAQs, policies and summaries. */
export function estimateSentence(d: DeliveryRegion): string {
  return d.sameDay
    ? `${d.label}: Standard Delivery in ${standardWindow}. ${sameDayPromise}. ${afterCutoff()}`
    : `${d.label}: Standard Delivery in ${standardWindow}`;
}
export const allEstimates = () => site.delivery.map(estimateSentence).join(". ") + ".";
