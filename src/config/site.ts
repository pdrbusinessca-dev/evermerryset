/**
 * Business facts — the single source for every customer-facing statement.
 *
 * `null` means NOT CONFIRMED. Pages render a visible "business decision
 * required" placeholder for null values, and every null here is a launch
 * blocker listed in LAUNCH_CHECKLIST.md. Never replace a null with a guess.
 */
export const site = {
  name: "EverMerry",
  tagline: "Make Every Season Special.",
  domain: "evermerry.ca",
  // Canonical URLs, sitemap and structured data use this. Set NEXT_PUBLIC_SITE_URL per environment.
  url: (process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "production" ? "https://evermerry.ca" : "http://localhost:3000")).replace(/\/+$/, ""),
  market: "Toronto, Ontario, Canada",
  locale: "en-CA",
  currency: "CAD",
  /**
   * THE delivery policy (owner, 13 Dec 2026; replaces the 10 Dec 2–4 / 2–6 day estimates).
   * Every page, the postal code checker, the FAQ, policies and the campaign read it from here
   * through src/lib/delivery.ts. `region` is the zone key in src/config/delivery-zones.ts.
   * - Toronto: same-day for orders placed before the cutoff (Toronto time), subject to address
   *   eligibility and operational availability; orders after the cutoff within `withinDays`.
   * - Outside Toronto (the farther areas): `minDays`–`maxDays` calendar days after purchase, never same-day.
   */
  delivery: [
    { region: "Toronto", label: "Inside Toronto", sameDay: true, withinDays: 2 },
    { region: "Outside Toronto", label: "Outside Toronto", sameDay: false, minDays: 1, maxDays: 3 },
  ],
} as const;

/**
 * Delivery services (owner's Christmas delivery campaign, 10 Dec 2026). The
 * postal code checker, delivery page, shipping policy, FAQ, campaign section
 all read from here, so they never disagree.
 *
 * LAUNCH BLOCKER: Shopify's checkout must actually charge $0 for standard
 * delivery to Toronto addresses before "free delivery" goes live (Shopify
 * rates are not changed from this project).
 */
export const deliveryServices = {
  /** Standard delivery is free within this region. */
  freeStandardRegion: "Toronto",
  /**
   * Same-day delivery (owner, 13 Dec 2026, reconfirmed 17:40): Toronto zone only, cutoff in Toronto local time,
   * every day. Always worded as "may be available": it depends on address eligibility and operational availability.
   */
  sameDay: {
    region: "Toronto",
    cutoffHour: 12,
    cutoffLabel: "12 PM",
    timeZone: "America/Toronto",
    conditions: "subject to address eligibility and operational availability",
    /**
     * FSAs eligible for same-day. null = every FSA in the verified Toronto zone
     * (src/config/delivery-zones.ts). Never extended to the outside-Toronto list.
     */
    eligibleFsas: null as readonly string[] | null,
  },
} as const;

/** Supplier identity (required before launch). */
export const business: Record<
  "legalName" | "operatingName" | "address" | "supportEmail" | "phone" | "supportHours" | "privacyContact",
  string | null
> = {
  legalName: null, // pending confirmation: never invent one
  operatingName: "EverMerry",
  // Owner-confirmed 10 Dec 2026 (postal code corrected from M3R to L3R 2G6);
  // Google Maps lists this street address under L3R 1R8: owner to confirm the postal code.
  address: "139 Main Street, Unionville, Markham, Ontario, L3R 2G6, Canada",
  supportEmail: null, // no email is displayed, by owner's decision
  phone: "+1 (437) 779-9662",
  supportHours: "Monday–Friday, 9:00 AM–5:00 PM Eastern Time",
  privacyContact: "telephone at +1 (437) 779-9662",
};

/**
 * WhatsApp support (owner, 10 Dec 2026). Change the number here only: the
 * floating button, the chat popup and the Contact page all use it.
 */
export const whatsapp = {
  /** International format, digits only, as wa.me expects. */
  number: "14377799662",
  display: "+1 (437) 779-9662",
  greeting: "Hi EverMerry! I visited your website and would like some assistance.",
  /** Prefill for links placed beside product and delivery information. */
  productQuestion: "Hi EverMerry! I have a question about your Christmas trees and delivery.",
} as const;

/** A wa.me link that opens a real WhatsApp chat with EverMerry, with the message filled in. */
export function whatsappUrl(text: string = whatsapp.greeting): string {
  return `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(text)}`;
}

/** Dialable form of `business.phone` for tel: links. */
export const phoneHref = "tel:+14377799662";

/** Operational policy decisions (required before launch). */
export const policy: Record<
  | "processingTime"
  | "shippingOrigin"
  | "deliveryAreas"
  | "shippingFees"
  | "carriers"
  | "tracking"
  | "failedDelivery"
  | "returnWindow"
  | "returnCondition"
  | "returnShippingCost"
  | "refundMethod"
  | "refundTiming"
  | "nonReturnable"
  | "cancellationWindow"
  | "paymentMethods"
  | "taxesIncluded"
  | "orderAcceptance"
  | "dataRetention"
  | "policyEffectiveDate",
  string | null
> = {
  processingTime: null,
  shippingOrigin: null,
  deliveryAreas: null,
  // Owner decision 10 Dec 2026 (Christmas delivery campaign).
  shippingFees: "Standard delivery is free across Toronto. For other areas, any shipping charge is shown at checkout",
  carriers: null,
  tracking: null,
  failedDelivery: null,
  returnWindow: null,
  returnCondition: null,
  returnShippingCost: null,
  refundMethod: null,
  refundTiming: null,
  nonReturnable: null,
  cancellationWindow: null,
  paymentMethods: null,
  taxesIncluded: null,
  orderAcceptance: null,
  dataRetention: null,
  policyEffectiveDate: null,
};

/** Accessory categories that upsell sections will show once real products exist in Shopify. */
export const upsellCategories = [
  "Christmas ornaments",
  "LED lights",
  "Tree skirts",
  "Tree toppers",
  "Storage bags",
] as const;

export type DeliveryWindow = (typeof site.delivery)[number];

/**
 * First-order discount offer (exit-intent popup and cart code field).
 * The popup stays OFF until `verifiedInShopify` is true: the code must exist in
 * Shopify (Discounts) as 5% off, limited to first orders, and be tested once
 * at the real checkout. Never advertise a code Shopify would reject.
 */
export const firstOrderOffer = {
  code: "MERRY5",
  percent: 5,
  verifiedInShopify: process.env.NEXT_PUBLIC_FIRST_ORDER_OFFER === "verified",
  headline: "A Little Something for Your Christmas",
  body: "Enjoy 5% OFF your first order and bring the magic of Christmas home.",
  cta: "GET MY 5% OFF",
} as const;

