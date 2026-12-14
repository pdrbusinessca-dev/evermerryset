import { storageLocation as s } from "@/config/site";

/**
 * The storage location as shown on the product page (map section). The address
 * itself lives in src/config/site.ts.
 */
const address = `${s.name}, ${s.street}, ${s.locality}, ${s.country}`;

/**
 * Optional Google Maps Embed API key (browser key, restricted by HTTP referrer
 * to the site's domains and to the Maps Embed API only). Embed keys are meant
 * to appear in the page's iframe address. Without one, Google's keyless
 * embed is used.
 */
const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY || "";

export const location = {
  city: "Mississauga",
  region: "Ontario",
  country: "Canada",
  storage: {
    name: s.name,
    street: s.street,
    locality: s.locality,
    full: s.full,
    phone: s.phone,
    phoneHref: s.phoneHref,
    note: s.note,
    label: s.label,
    phoneLabel: s.phoneLabel,
  },
  /** Street level. */
  zoom: 16,
  /** Google Maps embed for the address: the official Maps Embed API with a key, else Google's keyless embed. */
  mapEmbedUrl: embedKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(embedKey)}&q=${encodeURIComponent(address)}&zoom=16&language=en&region=CA`
    : `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=16&hl=en&output=embed`,
  usesEmbedApiKey: Boolean(embedKey),
  /** The owner's Google Maps link. */
  directionsUrl: s.mapsUrl,
  /** The address on Google Maps, for the preview notice. */
  placeUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
} as const;

/** Section copy (owner-approved, 10 Dec 2026). */
export const locationCopy = {
  title: "Stored in Mississauga, Ontario.",
  body: "EverMerry orders are stored and fulfilled in Mississauga, serving customers across Toronto and the Greater Toronto Area.",
  badge: s.label,
};
