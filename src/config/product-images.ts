/**
 * Product image assets. Single source for every product photo on the site.
 *
 * Originals are preserved unmodified in /assets/originals (not served).
 * Web masters live in /public/images/product with descriptive names; Next.js
 * <Image> generates responsive AVIF/WebP sizes from them on request.
 *
 * All supplied files are 800×800. Layouts never display them larger than
 * ~800 CSS px so they are not visibly upscaled; higher-resolution originals
 * should be requested from the supplier for large desktop and ad use.
 */
export type ImageCategory = "product" | "lifestyle" | "dimensions" | "lighting" | "detail" | "promotional";

export type ProductImageAsset = {
  src: string;
  original: string;
  width: number;
  height: number;
  alt: string;
  category: ImageCategory;
  /** Product figures printed in the image. Unverified until the owner confirms. */
  claims: string[];
  /** Marketing text is baked into the pixels. */
  textOverlay: boolean;
};

const img = (slug: string, original: string, rest: Omit<ProductImageAsset, "src" | "original" | "width" | "height">): ProductImageAsset => ({
  src: `/images/product/${slug}.webp`,
  original,
  width: 800,
  height: 800,
  ...rest,
});

export const productImages = {
  studioFront: img("tree-studio-front", "BIud681a21245479e.jpg.webp", {
    alt: "EverMerry Premium Christmas Tree, front view on a white background, lit with multicolour lights, with snow-tipped branches, pine cones and a black stand",
    category: "product",
    claims: [],
    textOverlay: false,
  }),
  livingRoomMulticolour: img("tree-living-room-multicolour", "gsPfae1a21245479e.jpg.webp", {
    alt: "The tree lit in multicolour in a sunlit living room beside a window, with wrapped gifts and baskets around the stand",
    category: "lifestyle",
    claims: [],
    textOverlay: false,
  }),
  dimensions: img("tree-dimensions", "kkfe571a06a9b34c7.jpg.webp", {
    alt: "Size diagram: the tree is 6 ft (182.88 cm) tall and 4 ft (1.2 m) wide, shown beside a 5 ft 11 in (1.8 m) person",
    category: "dimensions",
    claims: ["Height 6 ft (182.88 cm)", "Width 4 ft (1.2 m)"],
    textOverlay: true,
  }),
  lightingFeatures: img("tree-lighting-features", "uSsc1f1a21245479e.jpg.webp", {
    alt: "Lighting graphic: pre-lit design with 350 LED lights, dual colour, 11 light settings and a controller",
    category: "lighting",
    claims: ["Pre-lit", "350 LED lights", "Dual colour", "11 light settings", "Controller"],
    textOverlay: true,
  }),
  topDetail: img("tree-top-detail", "Ub21ed1a21245479e.jpg.webp", {
    alt: "Top of the tree on a white background, showing snow-tipped branches, a pine cone and the light string",
    category: "detail",
    claims: [],
    textOverlay: false,
  }),
  fullAppearance: img("tree-full-appearance", "8Td2021a21245479e.jpg.webp", {
    alt: "Snow-tipped branches and pine cones up close, with callouts for 1,078 branch tips and 40 pine cones",
    category: "detail",
    claims: ["1,078 branch tips", "40 pine cones"],
    textOverlay: true,
  }),
  pineConeDetail: img("tree-pine-cone-detail", "XCEad51a21245479e.jpg.webp", {
    alt: "Close-up of a snow-tipped pine cone among the tree's branches",
    category: "detail",
    claims: [],
    textOverlay: false,
  }),
  remoteControl: img("tree-remote-control", "9jh6331a21245479e.jpg.webp", {
    alt: "Remote control with on, off and timer buttons, 11 numbered settings, a mode button and dimming controls",
    category: "lighting",
    claims: ["Remote control", "Timer", "Colour change", "Multiple modes", "Dimming"],
    textOverlay: true,
  }),
  livingRoomWarmWhite: img("tree-living-room-warm-white", "9TA9e11a21245479e.jpg.webp", {
    alt: "The tree lit in warm white in a sunlit living room, with wrapped gifts beneath it and a lit garland at the window",
    category: "lifestyle",
    claims: [],
    textOverlay: false,
  }),
  fireplaceScene: img("tree-fireplace-scene", "Wjf3731a21245479e.jpg.webp", {
    alt: "The tree lit in multicolour beside a fireplace with stockings, an armchair and wrapped gifts",
    category: "promotional",
    claims: [],
    // "Striking centerpiece…" headline in the top-left; always cropped out.
    textOverlay: true,
  }),
  heroBanner: {
    src: "/images/hero/christmas-living-room-tree.png",
    original: "1c323e58-60e6-477b-91e9-6fe2962326ab.png",
    width: 1024,
    height: 1536,
    alt: "The Christmas tree styled with red, gold and green ornaments and warm white lights in a living room with a fireplace, wrapped gifts and a snowy window",
    category: "lifestyle",
    claims: [],
    // Styled scene: ornaments, gifts and decor are props, disclosed beside the image.
    textOverlay: false,
  },
} satisfies Record<string, ProductImageAsset>;

/**
 * Where the tree sits inside the hero banner (fractions of the image).
 * Used to make sure responsive crops never cut into the tree.
 */
export const heroTreeBounds = { left: 0.14, right: 0.86, top: 0.02, bottom: 0.89 } as const;

export type ProductImageId = keyof typeof productImages;

/** Main gallery, ordered for the purchase journey. Visually similar images are never adjacent. */
export const galleryOrder: ProductImageId[] = [
  "studioFront", // 1. Recognise exactly what is being bought
  "livingRoomMulticolour", // 2. Imagine it at home
  "dimensions", // 3. Understand the size
  "lightingFeatures", // 4. Appreciate the lighting
  "topDetail", // 5. Examine construction
  "fullAppearance", // 6. Density and pine cones
];

/** Placements outside the gallery (product cards only; never section backgrounds). */
export const placements = {
  lightingControl: "remoteControl",
} as const satisfies Record<string, ProductImageId>;
