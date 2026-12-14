"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logo } from "@/config/brand";
import { useCartLines } from "@/lib/cart";
import { openCart } from "@/lib/ui-events";
import { mainNav } from "./nav-links";

function CartButton() {
  const count = useCartLines().reduce((n, l) => n + l.quantity, 0);
  return (
    <button
      type="button"
      onClick={openCart}
      className="hdr-chip flex min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold"
    >
      Cart
      <span className="flex min-w-6 items-center justify-center rounded-full bg-candle px-1.5 text-xs leading-6 text-night tabular-nums shadow-[inset_0_1px_0_rgb(255_255_255/0.5)]">
        {count}
      </span>
      <span className="sr-only">{count === 1 ? " item" : " items"}, open cart</span>
    </button>
  );
}

/** True when the page behind (x, y) is dark: the hero banner, or a dark background colour. */
function darkBehind(x: number, y: number, header: HTMLElement): boolean {
  const below = document.elementsFromPoint(x, y).find((e) => !header.contains(e));
  if (!below) return false;
  // The hero says how its artwork reads (the Dec 2026 banners are light/cream).
  const hero = below.closest(".hero-art-section");
  if (hero) return hero.getAttribute("data-tone") === "dark";
  for (let n: Element | null = below; n; n = n.parentElement) {
    const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
    if (!m) continue;
    const [r, g, b, a = "1"] = m;
    if (+a < 0.5) continue;
    return (0.2126 * +r + 0.7152 * +g + 0.0722 * +b) / 255 < 0.45;
  }
  return false;
}

/**
 * Floating glass navigation. Desktop (1024px+): a centred capsule hovering over the page
 * (it takes no height, so the hero runs underneath). Tablet and mobile: a compact glass bar (the tablet banner's headline sits too close to the top for an overlay).
 * The glass follows what is behind it: a clear light film over the dark hero
 * and footer, a denser smoked forest glass over cream (the logo is light, so it
 * stays readable). Tone and scroll state are data attributes, set per frame
 * without React renders.
 */
export function SiteHeader() {
  const pathname = usePathname();
  // Menu state is tied to the current path, so it closes after navigating.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const headerRef = useRef<HTMLElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    const surface = surfaceRef.current;
    if (!header || !surface) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = surface.getBoundingClientRect();
      // Sample just below the glass's top edge, beside the centre (clear of the logo).
      const dark = darkBehind(r.left + r.width / 2, r.top + Math.min(20, r.height / 2), header);
      header.dataset.tone = dark ? "dark" : "light";
      // Home hero: the artwork carries the EverMerry logo. Hide the header's own
      // logo while that one is on screen, so the brand mark never shows twice.
      const hero = document.querySelector<HTMLElement>(".hero-art-section");
      const art = hero?.querySelector<HTMLElement>(".hero-art");
      if (hero && art) {
        const a = art.getBoundingClientRect();
        const wide = window.matchMedia("(min-width: 48rem)").matches;
        const end = Number(wide ? hero.dataset.logoEndD : hero.dataset.logoEndM) || 0;
        header.dataset.heroLogo = a.top + a.height * end > r.bottom ? "visible" : "hidden";
      } else delete header.dataset.heroLogo;
      header.dataset.scrolled = String(window.scrollY > 8);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return (
    <header ref={headerRef} data-tone="dark" data-scrolled="false" className="site-header sticky top-0 z-40 text-snow lg:h-0">
      <div className="lg:absolute lg:inset-x-0 lg:top-2.5 lg:px-6">
        <div
          ref={surfaceRef}
          className="hdr-surface mx-auto w-full lg:max-w-[min(52rem,calc(65vw_-_2rem))] lg:rounded-full lg:px-2"
        >
          <div className="flex h-16 items-center justify-between gap-2 px-5 sm:px-8 lg:h-[3.25rem] lg:px-3">
            <Link href="/" className="hdr-logo -ml-1 flex shrink-0 items-center rounded-full lg:ml-0" onClick={() => setOpenOn(null)}>
              {/* Supplied logo on a transparent background; height fits the bar, width follows the file's ratio. */}
              <Image
                src={logo.src}
                alt={logo.alt}
                width={logo.width}
                height={logo.height}
                priority
                quality={90}
                sizes="(min-width: 1024px) 72px, (min-width: 360px) 95px, 85px"
                className="h-[3.125rem] w-auto min-[360px]:h-14 lg:h-[2.6rem]"
              />
            </Link>
            <nav aria-label="Main" className="hidden md:block">
              <ul className="flex gap-0.5 text-[0.9rem]">
                {mainNav.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hdr-link flex min-h-11 items-center rounded-full px-4 text-snow/85 hover:text-snow">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="flex items-center gap-1">
              <CartButton />
              <button
                type="button"
                className="hdr-chip flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold md:hidden"
                aria-expanded={open}
                aria-controls="mobile-menu"
                onClick={() => setOpenOn(open ? null : pathname)}
              >
                {open ? "Close" : "Menu"}
              </button>
            </div>
          </div>
          {open && (
            <nav id="mobile-menu" aria-label="Mobile" className="border-t border-snow/15 md:hidden">
              <ul className="flex flex-col py-2">
                {mainNav.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} onClick={() => setOpenOn(null)} className="flex min-h-12 items-center px-5 text-xl font-semibold tracking-[-0.015em]">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
