import type { Product, Spec } from "./types";
import { galleryOrder, productImages } from "@/config/product-images";

/**
 * Local development catalog. Only CONFIRMED facts are filled in:
 * titles, sizes, dimensions, contents and the official prices. Everything else
 * is null until the business confirms it.
 * When Shopify is connected, Shopify becomes the source of truth and this
 * file is ignored.
 */
/**
 * Confirmed 6 ft specifications (checked 10 Dec 2026). Their provenance is
 * internal and recorded in docs/OWNER_DECISIONS.md only, never in site code.
 */
const supplier = (label: string, value: string): Spec => ({ label, value, status: "confirmed" });
const confirmed = (label: string, value: string): Spec => ({ label, value, status: "confirmed" });

/** Official sizes and prices, before taxes (owner, final approval 14 Dec 2026: 6 ft $43.90, 7 ft $47.90; previously $67.90 / $83.90). */
const SIZES = {
  "6 ft": { dimensions: '47.2" × 47.2" × 72" (W × D × H)', price: 4390 },
  "7 ft": { dimensions: '53.1" × 53.1" × 84" (W × D × H)', price: 4790 },
} as const;
type Size = keyof typeof SIZES;

/**
 * 6 ft figures are those stated in the supplier listing text. Not stated there,
 * so not published: remote control, timer, dimming.
 * Pine cones: 40 included with the 6 ft tree (owner, 10 Dec 2026; matches the
 * supplier's 6 ft "full appearance" graphic). Not assumed for the 7 ft.
 * None of the 6 ft figures are assumed for the 7 ft tree.
 */
const sizeSpecs = (size: Size): Spec[] =>
  size === "6 ft"
    ? [
        confirmed("Size", "6 ft"),
        confirmed("Dimensions", SIZES[size].dimensions),
        supplier("Lights", "350 LED, pre-lit"),
        supplier("Light colours", "Warm white and multicolour"),
        supplier("Light settings", "11 preset modes"),
        supplier("Branch tips", "1,078"),
        confirmed("Pine cones", "40 included"),
        supplier("Materials", "Plastic branches; plastic and steel stand"),
        supplier("Construction", "Hinged branches, sectional design"),
        supplier("Setup", "Assembly required; allow about 30–45 minutes to shape the branches"),
        supplier("Power", "Input 120 V, 60 Hz, 0.2 A; output 30 V, 0.2 A, 6 W"),
      ]
    : [
        confirmed("Size", "7 ft"),
        confirmed("Dimensions", SIZES[size].dimensions),
        // Owner, 13 Dec 2026: both sizes come pre-lit and with decorative pine cones. No counts are confirmed for 7 ft.
        confirmed("Lights", "Pre-lit LED"),
        { label: "Light settings", value: null },
        { label: "Branch tips", value: null },
        confirmed("Pine cones", "Included"),
        { label: "Materials", value: null },
        { label: "Power", value: null },
      ];

const sharedSpecs: Spec[] = [
  // Owner, Dec 2026: the tree includes the artificial tree, its stand and the instruction manual.
  confirmed("Included", "Artificial tree, stand and instruction manual"),
];

const variants = (handle: string) =>
  (Object.keys(SIZES) as Size[]).map((size) => ({
    id: `local:${handle}:${size.replace(" ", "")}`,
    title: size,
    selectedOptions: [{ name: "Size", value: size }],
    price: { amountCents: SIZES[size].price, currency: "CAD" as const },
    availableForSale: true,
    specs: sizeSpecs(size),
  }));

const sizeOption = { name: "Size", values: Object.keys(SIZES) };

const gallery = galleryOrder.map((id) => {
  const a = productImages[id];
  return { src: a.src, alt: a.alt, width: a.width, height: a.height };
});

export const catalog: Product[] = [
  {
    handle: "premium-christmas-tree",
    id: "local:premium-christmas-tree",
    kind: "tree",
    title: "Premium Christmas Tree",
    description: null,
    options: [sizeOption],
    variants: variants("premium-christmas-tree"),
    images: gallery,
    specs: sharedSpecs,
    availableForSale: true,
  },
  ...accessories(),
];

/**
 * Optional accessories (owner's names, descriptions and proposed retail
 * prices, Dec 2026). Photos supplied by the owner. Supplier availability,
 * exact product identity, quantities and specifications are NOT verified, so
 * each is marked `pendingConfirmation` ("Awaiting confirmation") and no
 * quantities, sizes, materials or technical details are shown.
 */
function accessories(): Product[] {
  const items = [
    {
      handle: "christmas-ornament-set",
      title: "Christmas Ornament Set",
      price: 1690,
      description: "Add a festive finishing touch to your Christmas tree with a beautiful assortment of traditional Christmas ornaments.",
      alt: "Red, green and gold Christmas ornaments arranged in a wooden organizer box",
    },
    {
      handle: "illuminated-star-tree-topper",
      title: "Illuminated Christmas Tree Star Topper",
      price: 1490,
      description: "Complete the top of your Christmas tree with an elegant illuminated star.",
      alt: "A glowing star-shaped topper on top of a Christmas tree",
    },
    {
      // Owner, 13 Dec 2026: CAD $9.90, red only. Photo supplied by the owner.
      handle: "red-velvet-christmas-tree-skirt",
      title: "Red Velvet Christmas Tree Skirt",
      price: 990,
      description:
        "Elegant red velvet Christmas tree skirt featuring decorative gold trim and matching gold ribbon details. Designed to beautifully cover the base of the Christmas tree and complete the festive decoration.",
      alt: "A scalloped red velvet tree skirt with gold trim and gold ribbon bows under a decorated Christmas tree",
      image: { file: "red-velvet-christmas-tree-skirt.jpg", width: 768, height: 768 },
    },
  ];
  return items.map(({ handle, title, price, description, alt, image }: (typeof items)[number] & { image?: { file: string; width: number; height: number } }) => ({
    handle,
    id: `local:${handle}`,
    kind: "accessory" as const,
    title,
    description,
    options: [],
    variants: [
      {
        id: `local:${handle}:default`,
        title: "Default",
        selectedOptions: [],
        price: { amountCents: price, currency: "CAD" as const },
        availableForSale: true,
      },
    ],
    images: [image ? { src: `/images/accessories/${image.file}`, alt, width: image.width, height: image.height } : { src: `/images/accessories/${handle}.webp`, alt, width: 640, height: 640 }],
    specs: [],
    pendingConfirmation: true,
    availableForSale: true,
  }));
}
