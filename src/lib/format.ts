import { site } from "@/config/site";

const money = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
});

/** Amounts are stored in cents to avoid floating-point errors. */
export function formatPrice(cents: number): string {
  return money.format(cents / 100);
}

export function formatDeliveryWindow(minDays: number, maxDays: number): string {
  return `${minDays}–${maxDays} calendar days`;
}
