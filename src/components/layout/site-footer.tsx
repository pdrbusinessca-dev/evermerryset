import Image from "next/image";
import Link from "next/link";
import { business, site, storageLocation } from "@/config/site";
import { logo } from "@/config/brand";
import { Container } from "@/components/ui/container";
import { CookiePreferencesButton } from "@/components/consent/consent-manager";
import { footerNav, policyNav } from "./nav-links";

/**
 * Footer in the header's glass language: the brand sits on the same smoked
 * forest glass as the header capsule (the supplied logo is light), and the two
 * link groups sit on frosted ivory glass with pill-shaped links. Soft pine and
 * candle light behind the panels gives the glass something to refract.
 * Extra space at the bottom on phones keeps the last links clear of the
 * floating WhatsApp button.
 */
export function SiteFooter() {
  return (
    <footer className="ftr relative mt-auto overflow-hidden text-pine" data-testid="site-footer">
      <Container className="relative pb-28 pt-12 sm:pb-24 sm:pt-14">
        <div className="grid gap-3 sm:grid-cols-12 sm:gap-4">
          <div className="ftr-brand flex flex-col gap-4 rounded-[1.75rem] px-6 py-6 text-snow sm:col-span-12 sm:flex-row sm:items-center sm:gap-6 sm:px-7 lg:col-span-4 lg:flex-col lg:items-start lg:justify-between lg:gap-8 lg:py-7" data-testid="footer-brand">
            <Link href="/" className="ftr-logo -m-1 self-start rounded-2xl p-1">
              <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} sizes="120px" quality={90} className="h-[4.25rem] w-auto" />
            </Link>
            <div className="text-[0.9375rem] leading-relaxed">
              <p className="font-display text-[1.375rem] leading-tight tracking-[-0.01em] text-snow">{site.tagline}</p>
              <p className="mt-2 text-snow/75">
                {site.market}. Prices in {site.currency}.
              </p>
              <p className="mt-1 text-[0.8125rem] text-snow/70" data-testid="footer-storage">
                {storageLocation.label}: {storageLocation.full}
              </p>
              {business.legalName && <p className="mt-1 text-snow/75">Operated by {business.legalName}</p>}
            </div>
          </div>

          <nav aria-labelledby="footer-store" className="ftr-panel rounded-[1.75rem] px-3 pb-3 pt-5 sm:col-span-5 lg:col-span-3">
            <h2 id="footer-store" className="px-3.5 text-[0.8125rem] font-semibold tracking-[0.01em] text-pine/70">
              Store
            </h2>
            <ul className="mt-2 grid grid-cols-2 gap-x-1 sm:grid-cols-1">
              {footerNav.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="ftr-link">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-policies" className="ftr-panel rounded-[1.75rem] px-3 pb-3 pt-5 sm:col-span-7 lg:col-span-5">
            <h2 id="footer-policies" className="px-3.5 text-[0.8125rem] font-semibold tracking-[0.01em] text-pine/70">
              Policies
            </h2>
            <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-x-1">
              {policyNav.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="ftr-link">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <CookiePreferencesButton className="ftr-link w-full" />
              </li>
            </ul>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
