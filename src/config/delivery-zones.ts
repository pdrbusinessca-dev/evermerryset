/**
 * Delivery zones for the postal code checker, by Forward Sortation Area (the
 * first three characters of a Canadian postal code). Only FSAs listed here get
 * an estimate; any other valid code is asked to contact us. Edit these lists to
 * change coverage. The estimate itself comes from `site.delivery` (by region).
 *
 * Shopify's shipping zones and rates stay authoritative at checkout.
 *
 * REVIEW BEFORE LAUNCH:
 * - "Toronto": the City of Toronto's residential FSAs (M1–M9). Non-residential
 *   codes (Canada Post facilities, business reply, government) are left out.
 * - "Outside Toronto": a PROPOSED starting list for the surrounding regions
 *   (York, Peel, Durham, Halton). EverMerry has not confirmed where it delivers
 *   outside Toronto (`policy.deliveryAreas` is still unset), so the owner must
 *   confirm or replace this list.
 */
export type DeliveryZone = { region: "Toronto" | "Outside Toronto"; confirmed: boolean; fsas: readonly string[] };

/**
 * THE single source of delivery eligibility (owner, 14 Dec 2026 22:17): exactly the 181 FSAs in BOTH Shopify
 * Local Delivery zones ("Express Local Delivery", $12.00) — Toronto and the GTA served (North York, Scarborough,
 * Etobicoke, Mississauga, Brampton, Vaughan, Markham, Richmond Hill and more). Every listed FSA gets Express
 * ($12.00) and FREE Standard. Change this list only together with both Shopify zones.
 */
export const expressFsas = `
M1B M1C M1E M1G M1H M1J M1K M1L M1M M1N M1P M1R M1S M1T M1V M1W
M1X M2H M2J M2K M2L M2M M2N M2P M2R M3A M3B M3C M3H M3J M3K M3L
M3M M3N M4A M4B M4C M4E M4G M4H M4J M4K M4L M4M M4N M4P M4R M4S
M4T M4V M4W M4X M4Y M5A M5B M5C M5E M5G M5H M5J M5K M5L M5M M5N
M5P M5R M5S M5T M5V M5W M5X M6A M6B M6C M6E M6G M6H M6J M6K M6L
M6M M6N M6P M6R M6S M7A M8V M8W M8X M8Y M8Z M9A M9B M9C M9L M9M
M9N M9P M9R M9V M9W L4T L4W L4X L4Y L4Z L5A L5B L5C L5E L5G L5H
L5J L5K L5L L5M L5N L5P L5R L5S L5T L5V L5W L6P L6R L6S L6T L6V
L6W L6X L6Y L6Z L7A L4H L4K L4L L6A L3P L3R L3S L3T L6B L6C L6G
L4B L4C L4E L4S L1V L1W L1X L1S L1T L1Z L1M L1N L1P L1R L1G L1H
L1J L1K L1L L6H L6J L6K L6L L6M L7L L7M L7N L7R L7S L7T L9T L4G
L3X L3Y L4J L6E L4V`.trim().split(/\s+/);

export const deliveryZones: DeliveryZone[] = [{ region: "Toronto", confirmed: true, fsas: expressFsas }];

/** Canadian postal code: letter-digit-letter digit-letter-digit, using only the letters Canada Post assigns. */
const POSTAL = /^([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])(\d[ABCEGHJ-NPRSTV-Z]\d)$/;

/** "m2n6x7", "M2N 6X7", "m2n-6x7" → "M2N 6X7"; null when not a valid Canadian postal code. */
export function normalizePostalCode(input: string): string | null {
  const m = input.toUpperCase().replace(/[\s-]/g, "").match(POSTAL);
  return m ? `${m[1]} ${m[2]}` : null;
}

export function zoneFor(postalCode: string): DeliveryZone | null {
  const fsa = postalCode.slice(0, 3);
  return deliveryZones.find((z) => z.fsas.includes(fsa)) ?? null;
}
