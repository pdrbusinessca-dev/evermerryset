# Product images: inventory, placement and gaps

Configuration: `src/config/product-images.ts`.

**Files**
- **Originals:** kept byte-for-byte in `assets/originals/` under their original names. This folder is not served.
- **Web copies:** in `public/images/product/`, renamed descriptively.
- **Delivery:** Next.js `<Image>` produces responsive AVIF and WebP sizes on request, so no extra copies were created.

## Inventory (all files: WebP, 800 × 800 px, RGB)

| # | Original file | Web file | What it shows | Category | Figures printed in image | Placement | Importance |
|---|---|---|---|---|---|---|---|
| 1 | BIud681a21245479e.jpg.webp | tree-studio-front | Whole tree on white, multicolour lights on, pine cones, snow-tipped branches, black stand | A. Main product | — | Gallery 1 (loads first) | Critical |
| 2 | gsPfae1a21245479e.jpg.webp | tree-living-room-multicolour | Tree lit multicolour in a sunlit room, stand visible, gifts | B. Lifestyle | — | Gallery 2 | High |
| 3 | kkfe571a06a9b34c7.jpg.webp | tree-dimensions | Size diagram beside a 5 ft 11 in person | C. Dimensions | 6 ft (182.88 cm) tall, 4 ft (1.2 m) wide | Gallery 3, plus the size block | High |
| 4 | uSsc1f1a21245479e.jpg.webp | tree-lighting-features | "Pre-lit design" graphic: warm and multicolour insets, controller | D. Lighting | 350 LED lights, dual colour, 11 light settings, controller | Gallery 4 | High |
| 5 | Ub21ed1a21245479e.jpg.webp | tree-top-detail | Tree top on white: branch tips, a pine cone, the light string | E. Detail | — | Gallery 5 | Medium |
| 6 | 8Td2021a21245479e.jpg.webp | tree-full-appearance | "Full appearance" graphic, branch and pine-cone callouts | E. Detail | 1,078 branch tips, 40 pine cones | Gallery 6, plus the density block | Medium |
| 7 | XCEad51a21245479e.jpg.webp | tree-pine-cone-detail | Dark, moody pine-cone close-up | E. Detail | — | Story scene (behind the text) | Medium |
| 8 | 9jh6331a21245479e.jpg.webp | tree-remote-control | Remote control graphic | D. Lighting | Timer, colour change, multiple modes, 11 settings, dimming | "Lights you control" | Medium |
| 9 | 9TA9e11a21245479e.jpg.webp | tree-living-room-warm-white | Tree lit warm white in a sunlit room, gifts at the base | B. Lifestyle | — | Hero | High |
| 10 | Wjf3731a21245479e.jpg.webp | tree-fireplace-scene | Tree lit multicolour by a fireplace, armchair, gifts; supplier headline printed top-left | F. Promotional | Headline "Striking centerpiece…" (marketing text) | Closing scene, always cropped from the bottom so the headline never shows | Supporting |

| 11 | 1c323e58-60e6-477b-91e9-6fe2962326ab.png (1024 × 1536 PNG) | hero/christmas-living-room-tree.png | Tree styled with red, gold and green ornaments and warm lights by a fireplace and snowy window, gifts, black stand visible | B. Lifestyle (hero banner) | — | Hero banner (replaces #9 there) | Critical |

No image was discarded. #9 (warm-white living room) is no longer placed after the hero change; it is kept as a spare lifestyle shot for ads.

**Placement choices**
- **Fireplace scene (#10):** kept out of the gallery because of its baked-in headline.
- **Pine-cone close-up (#7):** moved out of the gallery. Next to the other detail shots it would repeat them, and its dark tones suit the story scene behind text.
- **Gallery order:** the two infographics (#4 and #6) never sit side by side.

## Figures needing confirmation

Every figure printed in images #3, #4, #6 and #8 appears on the page marked "awaiting confirmation". No supplier listing matching these exact figures was found, and near-identical trees are sold with different counts. Confirm each against the actual supplier SKU's specification sheet, then set `status: "confirmed"` in `src/lib/commerce/catalog.ts`.

On the remote graphic (#8), one button is printed "6639H", which looks like a misprint. Confirm the real timer options before quoting them.

## Gaps and limits

1. **Higher resolution:** request higher-resolution originals (at least 2000 px) from the supplier. At 800 px the hero and story photos are slightly soft on large high-density desktop screens, so layouts cap their display size.
2. **Accessory photos:** none exist for the pine cones, lights or ornament set. Their cards and cart lines show line icons until real photos are supplied.
3. **Usage rights:** these look like supplier marketplace images. Confirm written permission to use them on the site and in Meta ads.
4. **Ad crops:** square (1:1) and vertical (9:16) crops are needed for Meta. Use #9 or #2 for lifestyle ads and #1 for product ads.
5. **Lights off:** optional photos of the tree unlit, to show the branches alone.
6. **Unboxing and setup:** optional photos once the construction details are confirmed.
