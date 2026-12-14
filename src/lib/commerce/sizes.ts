/** Customer-facing size names. Option values stay "6 ft" / "7 ft", as in Shopify. */
export const SIZE_NAMES: Record<string, string> = { "6 ft": "Standard", "7 ft": "Large" };

/** "Standard 6 ft", or the raw value when it has no customer-facing name. */
export const sizeName = (value: string) => (SIZE_NAMES[value] ? `${SIZE_NAMES[value]} ${value}` : value);
