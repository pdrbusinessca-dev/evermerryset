import Link from "next/link";
import type { CSSProperties } from "react";

/**
 * Link laid exactly over a button drawn in the banner artwork.
 * Without `text` it is transparent (the artwork shows the label).
 * With `text` it covers the drawn button with a real one in the same style,
 * used where the artwork's wording is outdated.
 */
export function HeroHotspot({ id, href, label, text, style }: { id: string; href: string; label: string; text?: string; style: CSSProperties }) {
  if (text) {
    return (
      <Link href={href} className="hero-hit hero-hit-cover" style={style} data-hotspot={id}>
        {text}
      </Link>
    );
  }
  return (
    <Link href={href} aria-label={label} className="hero-hit" style={style} data-hotspot={id}>
      <span className="sr-only">{label}</span>
    </Link>
  );
}
