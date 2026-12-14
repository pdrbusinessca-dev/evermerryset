# Aosom review import: status and what is needed

**Status: SHOWN UNDER A LICENCE, WITHOUT NAMING THE PUBLISHER (10 Dec 2026).** On 10 Dec 2026 the owner supplied a licence from Aosom Canada Inc. to EverMerry. It is non-exclusive, royalty-free, worldwide and lasts until terminated by written notice. Its terms:
- **Independent brand:** the reviews may be displayed under EverMerry's own brand with no requirement to show Aosom's name, logos, domain, listing URLs, product numbers or other identifiers. Aosom need not be presented as supplier, partner or affiliate.
- **Covered content:** review text, star ratings, dates, display names (subject to privacy), and aggregate rating and count calculated from these reviews.
- **Adjustments:** reasonable formatting, layout and anonymization are allowed, preserving each review's meaning, sentiment and context.
- **Where:** the website, product pages, review sections and product promotions; digital advertising only where expressly approved.

**Customer photos (corrected 10 Dec 2026):** the earlier note that no review had photos was wrong: the photos load lazily and the first check missed them. The live listing has **9 reviews and 6 customer photos on 4 of them** (TALI hughes 1; the 4-star anonymous review of 13 Feb 2025 1; Isabelle Lemay 3; the anonymous review of 24 Nov 2024 1). The owner confirmed on 10 Dec 2026 that Aosom approved photo use in writing; keep that confirmation on file, since the two licence texts supplied list text, ratings, dates, names and aggregates only. `internal/reviews/photo-manifest.json` maps each photo to its review with its source address, size (600×800, one 445×800, the largest Aosom serves) and SHA-256. `tools/import-review-photos.py` imports them all and checks each file; the site shows a photo only once its verified file is in `public/images/reviews/`.

**To do:** the copy supplied has no signature, date or signatory name, and its "Original Product Reference" is a placeholder. Keep a signed, dated original on file. Get express approval before using the reviews in ads.

**How the site uses it:**
- `src/content/reviews/licensed-6ft-tree.ts` holds the 9 reviews. Text, titles, ratings and dates are unchanged. The publisher's placeholder name "Aosom Customer" is shown as "Anonymous Customer" (anonymization the licence allows). No publisher name, URL or identifiers appear anywhere in site code; the verbatim original is archived in `internal/reviews/`.
- Each card says "Review first published by another retailer". The summary notes they are reviews of the Standard 6 ft tree, shared with permission, not reviews of EverMerry orders, and that delivery comments describe that retailer's service. The licence does not require this; consumer-protection rules on misleading representations still apply, and the owner's standing rule is not to present them as EverMerry customer experiences. Have this wording checked in the legal review.
- Under the title: "4.9 ★ | 9 product reviews", computed from the 9 shown reviews. No rating schema markup (search engines don't allow ratings taken from another site).

*The notes below describe the earlier import, for reference.*

**Status: IMPORTED (10 Dec 2026).** Aosom Canada authorized EverMerry to reproduce the review text, star ratings, dates and reviewer display names on its product page. The owner supplied the authorization letter in chat on 10 Dec 2026. All 9 reviews were copied verbatim from the live page the same day (text with its original spacing and line breaks, titles, names, ratings and dates; 0 duplicates). Names are shown exactly as published, including "Aosom Customer", because the letter makes any anonymization subject to Aosom's conditions. Each card says "Originally published on Aosom.ca". Ratings from these reviews are never put into structured data.

**Attribution (reviewed 10 Dec 2026):** the record of the letter covers reproducing review text, ratings, dates and display names on the EverMerry product page. It does not say the reviews may be shown without naming Aosom, and it defers to Aosom's "approved conditions", which have not been received. The owner also instructed publication with clear Aosom.ca attribution. So "Originally published on Aosom.ca" stays on every card, and the rating under the title reads "4.9 ★ | 9 product reviews on Aosom.ca". Only remove the platform name if Aosom confirms in writing that unattributed reproduction is allowed; then drop `on {source}` in `rating-summary.tsx` and the `review-source` line in `customer-reviews.tsx`. The site does not link to Aosom's product page, and the supplier URL, item number and listing title stay server-side.

**Still to do:** keep the signed original of the letter on file (the copy supplied has no signatory name or date), and get Aosom's "approved conditions" that the letter refers to, in case they require changes to attribution or display.

## Source (inspected 2026-12-09 in a normal browser, with no scraping or internal APIs)
- **Page:** HOMCOM 6 Foot Prelit Artificial Christmas Tree with Dual Colour LED Light, Hinged Xmas Tree for Home Office Holiday, Aosom.ca item 830-871V80MX
- **Aggregate:** 4.9 average from 9 ratings (5★ × 8, 4★ × 1). All 9 have written text, and all are shown on one page.

| # | Name as published | Shown on EverMerry as | ★ | Date | Language | Photos/videos |
|---|---|---|---|---|---|---|
| 1 | Marion Anderson | Marion Anderson | 5 | 2025-11-24 | en | none |
| 2 | Joanna | Joanna | 5 | 2025-11-16 | en | none |
| 3 | Jeff | Jeff | 5 | 2025-11-13 | en | none |
| 4 | TALI hughes | TALI hughes | 5 | 2025-10-03 | en | none |
| 5 | Aosom Customer | Anonymous Customer | 4 | 2025-02-13 | en | none |
| 6 | Isabelle Lemay | Isabelle Lemay | 5 | 2024-11-24 | fr | none |
| 7 | Aosom Customer | Anonymous Customer | 5 | 2024-11-24 | en | none |
| 8 | Aosom Customer | Anonymous Customer | 5 | 2024-11-15 | en | none |
| 9 | Boater | Boater | 5 | 2024-10-10 | en | none |

- **Photos:** no review contains photos or videos, so there is nothing to authorize on that front.
- **Labels:** no "verified purchase" label is shown on the source.
- **Export:** no public export, API or feed for reviews was found. Aosom's review guidelines grant Aosom a license over submitted content; they grant nothing to third parties.
- **Review texts:** NOT copied into this project, because they are protected content and no permission is on file.

## Needed to complete the import
1. **Written permission from Aosom** to republish these 9 reviews (texts, ratings, dates, names) on evermerry.ca. Ask through their dropshipper programme (link in the aosom.ca footer) or customerservice@aosom.ca. A review data export from Aosom's dropshipper channel would be the ideal source.
2. **Confirmation of the product match:** that EverMerry sells exactly item 830-871V80MX from Aosom.
3. **Legal review:** confirm that showing another retailer's reviews, clearly attributed, is not misleading under the Competition Act. Some reviews describe Aosom's delivery and service ("arrived the next day", "received the tree quite fast"); the section discloses this, but it needs sign-off.
4. **Then:** add the 9 reviews verbatim to `src/content/reviews/aosom-homcom-6ft.ts`, set `summary` to the source aggregate, and set `authorization` (status "granted", grantedBy, grantedOn, reference, legalReviewDone: true; photosAllowed stays false while there are no photos).

## How it works (updated 10 Dec 2026)
- `src/lib/reviews/types.ts` defines the data shape. Text is verbatim, dates are ISO, the language is kept and nothing is translated.
- `src/lib/reviews/normalize.ts` handles the display rules:
  - Only "Aosom Customer" becomes "Anonymous Customer".
  - A source shows only when its status is "granted" and the legal review is done.
- `src/lib/reviews/display.ts` merges EverMerry's own reviews (first) with authorized third-party sources:
  - It removes exact duplicates (same author, date, rating and text).
  - It never sets "verified purchase" on imported reviews.
  - It computes the average, count and distribution from the reviews actually shown.
- `src/components/reviews/customer-reviews.tsx` is the single "Customer Reviews" section:
  - The summary card shows the average, stars, count and a 5–1★ distribution; clicking a row filters by rating.
  - Cards appear 6 at a time, with "Show more reviews".
  - Each imported card says "Originally published on Aosom.ca" on its own line, and the summary names the source as plain text (no link to the supplier's page). A line notes that those reviews describe that retailer's service.
  - With no reviews it shows the empty state.
- **Structured data:** `aggregateRating` comes only from EverMerry's own reviews. Reviews from other sites are never marked up, because search engines don't allow ratings aggregated from other websites.
- **Layout preview:** `/dev/reviews-preview` shows the populated design with clearly labelled sample text. It exists only in builds made with `REVIEWS_PREVIEW=1` and returns 404 in production.
