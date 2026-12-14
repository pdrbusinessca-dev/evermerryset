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

/** Short figure for estimate cards: "Same day" / "1–3 calendar days". */
export function estimateFigure(d: DeliveryRegion): string {
  return d.sameDay ? "Same-day delivery available" : `${d.minDays}–${d.maxDays} calendar days`;
}
/** The line under the figure. */
export function estimateDetail(d: DeliveryRegion): string {
  return d.sameDay
    ? `Order before ${sd.cutoffLabel} (Toronto time) and your tree may arrive the same day, ${sd.conditions}. Orders placed after ${sd.cutoffLabel} are estimated to arrive within ${d.withinDays} calendar days.`
    : "Fast delivery to your area, estimated after purchase. Same-day delivery is not offered here.";
}
/** One sentence per region, for FAQs, policies and summaries. */
export function estimateSentence(d: DeliveryRegion): string {
  return d.sameDay
    ? `${d.label}: same-day delivery may be available for eligible orders placed before ${sd.cutoffLabel} (Toronto time), ${sd.conditions}; orders placed after ${sd.cutoffLabel} are estimated to arrive within ${d.withinDays} calendar days`
    : `${d.label}: estimated delivery ${d.minDays}–${d.maxDays} calendar days after purchase`;
}
export const allEstimates = () => site.delivery.map(estimateSentence).join(". ") + ".";
