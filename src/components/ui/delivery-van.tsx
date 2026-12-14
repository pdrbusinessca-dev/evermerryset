import type { ReactNode } from "react";

/**
 * The EverMerry delivery van: white body, red trim, gold pinstripe and the
 * EverMerry star (an original drawing; no carrier logo). Used by the
 * "How your tree arrives" timeline and the Christmas delivery section.
 * `wheel` lets a caller animate the wheels; static wheels by default.
 */
export function DeliveryVanArt({ width = 58, height = 36, wheel }: { width?: number; height?: number; wheel?: (cx: number) => ReactNode }) {
  const staticWheel = (cx: number) => (
    <g>
      <circle cx={cx} cy="30" r="5" fill="#1f2a26" />
      <circle cx={cx} cy="30" r="2.3" fill="#e8ebe7" />
      <rect x={cx - 0.5} y="25.6" width="1" height="2.6" rx="0.5" fill="#e8ebe7" />
    </g>
  );
  const w = wheel ?? staticWheel;
  return (
    <svg viewBox="0 0 64 40" width={width} height={height} aria-hidden="true" focusable="false" className="overflow-visible">
      <ellipse cx="32" cy="36.4" rx="26" ry="2.2" fill="rgb(14 36 29 / 0.16)" />
      {/* cargo box */}
      <rect x="4" y="5" width="37" height="23" rx="3" fill="#ffffff" stroke="#d6dbd6" strokeWidth="0.8" />
      <path d="M4 8a3 3 0 0 1 3-3h31a3 3 0 0 1 3 3v1.2H4z" fill="#c8102e" />
      {/* side band and gold pinstripe */}
      <path d="M4 22.4c10-3.6 24-4.2 54-1.2v2.6c-30-2.6-44-2-54 1.4z" fill="#c8102e" />
      <path d="M4 21.2c10-3.6 24-4.2 54-1.2" fill="none" stroke="#d4a64a" strokeWidth="0.7" />
      {/* cab */}
      <path d="M41 9.5h8.6c.8 0 1.5.4 2 1l6.2 7.4c.5.6.7 1.3.7 2V28H41z" fill="#ffffff" stroke="#d6dbd6" strokeWidth="0.8" />
      <path d="M45.4 11.6h3.8l5.6 6.6h-9.4z" fill="#2c3d37" />
      <path d="M41 9.5h8.6c.8 0 1.5.4 2 1l.6.7H41z" fill="#c8102e" />
      <line x1="44" y1="12" x2="44" y2="26.5" stroke="#d6dbd6" strokeWidth="0.7" />
      <rect x="56.6" y="21.6" width="2" height="1.8" rx="0.5" fill="#e7b24e" />
      {/* EverMerry star */}
      <path d="M17 11.2l1.05 2.2 2.4.3-1.75 1.65.45 2.35L17 16.55l-2.15 1.15.45-2.35-1.75-1.65 2.4-.3z" fill="#d4a64a" />
      {/* bumper */}
      <rect x="2.4" y="27" width="57.6" height="2.4" rx="1.2" fill="#2c3d37" />
      {w(15)}
      {w(49)}
    </svg>
  );
}
