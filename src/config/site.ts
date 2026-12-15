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
   * THE delivery policy (owner, 14 Dec 2026). Every page reads it from here through src/lib/delivery.ts.
   * - Standard: free, 1–3 business days (`deliveryServices.standard`).
   * - Express Local Delivery, see `deliveryServices.sameDay`: before 12:00 PM by 8:00 PM the same day; at or after
   *   12:00 PM by 12:00 PM the following day (owner, 14 Dec 2026 15:17). Free Standard is always available.
   * `region` is the zone key in src/config/delivery-zones.ts. `minDays`–`maxDays` are BUSINESS days.
   */
  // One region (owner, 14 Dec 2026 22:17): Toronto and the GTA, exactly the FSAs in src/config/delivery-zones.ts.
  delivery: [
    { region: "Toronto", label: "Toronto & GTA", sameDay: true, withinDays: 3 },
  ] as readonly (
    | { region: "Toronto" | "Outside Toronto"; label: string; sameDay: true; withinDays: number }
    | { region: "Toronto" | "Outside Toronto"; label: string; sameDay: false; minDays: number; maxDays: number }
  )[],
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
  /** Standard delivery window, in business days. */
  standard: { minDays: 1, maxDays: 3 },
  /**
   * Same-day delivery (owner, 13 Dec 2026, reconfirmed 17:40): Toronto zone only, cutoff in Toronto local time,
   * every day. Always worded as "may be available": it depends on address eligibility and operational availability.
   */
  sameDay: {
    region: "Toronto",
    cutoffHour: 12,
    cutoffLabel: "12:00 PM",
    deliverByLabel: "8:00 PM",
    timeZone: "America/Toronto",
    conditions: "subject to address eligibility and operational availability",
    /**
     * Toronto FSAs the owner has verified as serviceable same-day, e.g. ["M5V"]. Empty = none verified yet, so
     * the postal code checker makes no same-day claim for any address. null = every Toronto-zone FSA.
     */
    eligibleFsas: null as readonly string[] | null, // every FSA in src/config/delivery-zones.ts (owner, 14 Dec 2026 22:17)
  },
} as const;

/**
 * EverMerry's warehouse and operations location (owner, 14 Dec 2026): where its inventory is stored. Change it here only.
 * Not EverMerry's registered legal address. `phone` is the storage facility's own number, never EverMerry's
 * customer service line (that is `business.phone`, +1 (437) 779-9662).
 * It is self-storage: never present it as a store, pickup point or returns address. See docs/OPERATIONS.md.
 */
export const storageLocation = {
  name: "Apple Self Storage – Erindale",
  street: "1010 Central Pkwy W",
  locality: "Mississauga, ON L5C 0A6",
  country: "Canada",
  full: "Apple Self Storage – Erindale, 1010 Central Pkwy W, Mississauga, ON L5C 0A6, Canada",
  phone: "+1 647-977-0513",
  phoneHref: "tel:+16479770513",
  mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=Apple+Self+Storage%2C+1010+Central+Pkwy+W%2C+Mississauga%2C+ON+L5C+0A6%2C+Canada",
  label: "Warehouse & Operations Location",
  note: "EverMerry's inventory is stored here. Not a store, pickup point or returns address. Apple Self Storage is the storage facility, not affiliated with EverMerry.",
  phoneLabel: "Storage facility phone (Apple Self Storage, not EverMerry customer service)",
} as const;

/** Supplier identity (required before launch). */
export const business: Record<
  "legalName" | "operatingName" | "address" | "supportEmail" | "phone" | "supportHours" | "privacyContact",
  string | null
> = {
  legalName: null, // pending confirmation: never invent one
  operatingName: "EverMerry",
  // Owner decision 14 Dec 2026: the storage location is the published address.
  address: storageLocation.full,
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
  shippingOrigin: storageLocation.locality,
  deliveryAreas: null,
  // Owner decision 10 Dec 2026 (Christmas delivery campaign).
  shippingFees: "Standard Delivery is free (CAD $0)",
  carriers: null,
  tracking: null,
  failedDelivery: null,
  // Returns, refunds and cancellation: owner decisions, 14 Dec 2026 02:03.
  returnWindow: "14 calendar days after you receive your order to request a return",
  returnCondition: "products must be unused, unassembled and in their original packaging",
  returnShippingCost:
    "For change-of-mind returns, you pay the return shipping. For verified damaged, defective or incorrectly supplied products, EverMerry covers the applicable return shipping",
  refundMethod: "the original payment method",
  refundTiming: "within 10 calendar days after we receive and inspect the returned product",
  nonReturnable:
    "items showing signs of use, assembly or customer-caused damage are not eligible for a voluntary return. This does not limit your rights for damaged, defective or incorrectly supplied products, or under consumer protection law",
  cancellationWindow: "until your order is dispatched",
  paymentMethods: null, // shown on Shopify's checkout; not listed here
  taxesIncluded: "prices are shown before applicable taxes. Taxes are calculated and itemized at checkout, so you can review the final amount before you pay",
  orderAcceptance: null,
  dataRetention: "we keep it only as long as necessary for the purposes described in this policy and to meet applicable legal obligations",
  // The production build date in Toronto, i.e. the date this version is published.
  policyEffectiveDate: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "long", day: "numeric" }).format(new Date()),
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

