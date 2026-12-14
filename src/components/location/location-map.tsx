import { location } from "@/config/location";

/**
 * The storage location on Google Maps: an embedded Google map of the address, in a
 * rounded frame matching the site's cards. Loads lazily (it sits below the
 * purchase section) and only when it comes near the screen.
 *
 * The static preview on claude.ai cannot show third-party frames, so builds
 * made for it (EM_PREVIEW=1) show a clear notice with a link instead of a
 * blocked frame. The live site always shows the map.
 */
export function LocationMap() {
  const w = location.storage;
  const frame =
    "relative aspect-[4/3] w-full overflow-hidden rounded-[1.75rem] border border-pine/15 bg-surface shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_24px_48px_-30px_rgb(14_36_29/0.45)] sm:aspect-[16/11]";

  if (process.env.EM_PREVIEW === "1") {
    return (
      <div className={`${frame} flex flex-col items-center justify-center gap-3 px-6 text-center`} data-testid="location-map" data-map="preview-notice">
        <svg aria-hidden viewBox="0 0 24 24" className="size-8 fill-none stroke-pine" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11z" />
          <circle cx="12" cy="10" r="2.2" className="stroke-candle" />
        </svg>
        <p className="max-w-[34ch] text-[0.9375rem] text-ink">The Google map of {w.street} appears here on the live site. This preview can&apos;t display embedded maps.</p>
        <a href={location.placeUrl} target="_blank" rel="noopener noreferrer" className="text-[0.9375rem] font-semibold text-pine underline decoration-candle underline-offset-4">
          View on Google Maps
        </a>
      </div>
    );
  }

  return (
    <div className={frame} data-testid="location-map" data-map="google">
      <iframe
        src={location.mapEmbedUrl}
        title={`Google Map showing EverMerry's storage location: ${w.full}`}
        className="absolute inset-0 size-full border-0"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
