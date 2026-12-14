/**
 * Location shown in the "Markham" section of the product page.
 *
 * WAREHOUSE (owner-confirmed 10 Dec 2026): 139 Main Street, Unionville,
 * Markham, Ontario, L3R 2G6, Canada.
 * Google Maps (checked 10 Dec 2026) resolves the street address to
 * "139 Main St Unionville, Unionville, ON", the same point on Main Street
 * Unionville that OpenStreetMap gives, but lists the postal code as L3R 1R8.
 * The site keeps the owner's L3R 2G6 until the owner confirms which is right
 * (see LAUNCH_CHECKLIST.md).
 */
/**
 * The address as given to Google (map and directions). The postal code is
 * left out on purpose: with it, Google's directions match the address to a
 * business at that number ("NextDoor Restaurant, 139 Main St Unionville");
 * without it, Google resolves the street address itself (pin at 43.86540,
 * -79.31016, checked 10 Dec 2026). The site still shows the full address.
 */
const address = "139 Main St Unionville, Markham, ON, Canada";

/**
 * Optional Google Maps Embed API key (browser key, restricted by HTTP referrer
 * to the site's domains and to the Maps Embed API only). Embed keys are meant
 * to appear in the page's iframe address. Without one, Google's keyless
 * embed is used.
 */
const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY || "";

export const location = {
  city: "Markham",
  region: "Ontario",
  country: "Canada",
  warehouse: {
    street: "139 Main Street, Unionville",
    locality: "Markham, Ontario, L3R 2G6",
    full: "139 Main Street, Unionville, Markham, Ontario, L3R 2G6, Canada",
  },
  /** Street level: Main Street Unionville, its side streets and landmarks. */
  zoom: 16,
  /** Google Maps embed for the address: the official Maps Embed API with a key, else Google's keyless embed. */
  mapEmbedUrl: embedKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(embedKey)}&q=${encodeURIComponent(address)}&zoom=16&language=en&region=CA`
    : `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=16&hl=en&output=embed`,
  usesEmbedApiKey: Boolean(embedKey),
  /** Google Maps directions to the address (official Maps URLs; opens the Google Maps app on phones). */
  directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`,
  /** The address on Google Maps, for the preview notice. */
  placeUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
} as const;

/** Section copy (owner-approved, 10 Dec 2026). */
export const locationCopy = {
  title: "Based in Markham, Ontario.",
  body: "EverMerry operates from Markham, Ontario, serving customers across Toronto and the Greater Toronto Area.",
  badge: "Ontario business",
};
