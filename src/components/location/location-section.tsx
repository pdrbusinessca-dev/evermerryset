import { location, locationCopy } from "@/config/location";
import { business, phoneHref } from "@/config/site";
import { LocationMap } from "./location-map";

/** Storage location on an embedded Google map. Not an invitation to visit. */
export function LocationSection() {
  const w = location.storage;
  return (
    <section id="location" aria-labelledby="location-title" className="scroll-mt-20 bg-snow pt-12 font-ui sm:pt-16">
      <div className="mx-auto grid max-w-(--container-site) items-center gap-8 px-5 sm:px-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-candle/50 bg-surface px-3 py-1 text-[0.8125rem] font-medium text-pine"
            data-testid="location-badge"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 text-candle">
              <path d="M8 1.5l1.6 3.6 3.9.4-2.9 2.6.8 3.9L8 10l-3.4 2 .8-3.9L2.5 5.5l3.9-.4z" fill="currentColor" />
            </svg>
            {locationCopy.badge}
          </span>
          <h2 id="location-title" className="type-h2 mt-4">
            {locationCopy.title}
          </h2>
          <p className="mt-3 max-w-[46ch] text-[1rem] leading-relaxed text-ink">{locationCopy.body}</p>
          <p className="mt-5 flex items-center gap-2 text-[0.9375rem] font-medium text-pine" data-testid="location-label">
            <svg aria-hidden viewBox="0 0 20 20" className="size-4.5 shrink-0 text-candle">
              <path d="M10 18s6-5.2 6-10a6 6 0 10-12 0c0 4.8 6 10 6 10z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="10" cy="8" r="2.2" fill="currentColor" />
            </svg>
            {location.city}, {location.region}, {location.country}
          </p>
          <address className="mt-1 pl-6.5 text-[0.875rem] not-italic leading-relaxed text-muted" data-testid="location-address">
            {w.name}
            <br />
            {w.street}
            <br />
            {w.locality}
            <br />
          </address>
          <p className="mt-2 pl-6.5 text-[0.875rem] text-ink" data-testid="location-support">
            EverMerry customer service:{" "}
            <a href={phoneHref} className="font-semibold text-pine underline underline-offset-4">
              {business.phone}
            </a>
          </p>
          <p className="mt-1 pl-6.5 text-[0.8125rem] text-muted" data-testid="location-facility-phone">
            {w.phoneLabel}: {w.phone}
          </p>
          <p className="mt-2 pl-6.5 text-[0.8125rem] text-muted">{w.note}
          </p>
          <a
            href={location.directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-pine px-5 text-[0.9375rem] font-semibold text-snow shadow-[0_10px_24px_-14px_rgb(14_36_29/0.8)] transition-[background-color,transform,box-shadow] duration-200 hover:bg-night-2 hover:shadow-[0_14px_28px_-14px_rgb(14_36_29/0.85)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle"
            data-testid="location-directions"
          >
            <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 2.5l7.5 7.5-7.5 7.5L2.5 10z" />
              <path d="M8 11.5V9.5h4M10.5 8l1.5 1.5-1.5 1.5" />
            </svg>
            View on Google Maps
            <span className="sr-only"> (opens Google Maps in a new tab)</span>
          </a>
        </div>
        <div>
          <LocationMap />
        </div>
      </div>
    </section>
  );
}
