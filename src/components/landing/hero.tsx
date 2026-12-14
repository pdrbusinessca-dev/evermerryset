import { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { heroBanner as b } from "@/config/hero-banner";
import { HeroHotspot } from "./hero-hotspot";

type Box = { left: string; top: string; width: string; height: string };
const vars = (m: Box, d: Box) =>
  ({
    "--m-l": m.left,
    "--m-t": m.top,
    "--m-w": m.width,
    "--m-h": m.height,
    "--d-l": d.left,
    "--d-t": d.top,
    "--d-w": d.width,
    "--d-h": d.height,
  }) as CSSProperties;

/**
 * Hero: the supplied banner artwork, art-directed with <picture>.
 * Below 48rem (768px) the vertical banner, from 48rem the wide banner. The
 * browser downloads only the matching source. One transparent, labelled link
 * sits exactly over the "Order Your Christmas Tree Today" button drawn in the
 * artwork and leads to the tree (#offer). The banner stays still; its lower
 * edge dissolves into the page, and the product section rises in below it.
 */
export function Hero() {
  const common = { alt: b.alt, sizes: "100vw", quality: 90 };
  const {
    props: { srcSet: desktopSrcSet, src: desktopSrc },
  } = getImageProps({ ...common, src: b.desktop.src, width: b.desktop.width, height: b.desktop.height });
  const { props: mobile } = getImageProps({
    ...common,
    src: b.mobile.src,
    width: b.mobile.width,
    height: b.mobile.height,
    loading: "eager",
    fetchPriority: "high",
  });

  return (
    <section
      aria-labelledby="hero-title"
      data-tone="light"
      data-logo-end-m={b.logoEnd.mobile}
      data-logo-end-d={b.logoEnd.desktop}
      className="hero-art-section relative bg-snow"
    >
      <h1 id="hero-title" className="sr-only">
        {b.headline}
      </h1>
      <div className="hero-art">
        <picture>
          <source media={`(min-width: ${b.desktopFrom})`} srcSet={desktopSrcSet ?? desktopSrc} sizes="100vw" width={b.desktop.width} height={b.desktop.height} />
          <img {...mobile} alt={b.alt} />
        </picture>
        {/* Soft dissolve of the banner's lower edge into the page colour. */}
        <span aria-hidden className="hero-dissolve" />
        <HeroHotspot id="shop" href="/#offer" label="Order your Christmas tree today" style={vars(b.hotspots.shop.mobile, b.hotspots.shop.desktop)} />
      </div>
    </section>
  );
}
