/**
 * Line-drawn stand-ins for accessories that have no product photo yet.
 * Deliberately schematic so they can't be mistaken for photos of the product.
 */
export function AccessoryIcon({ handle, className = "" }: { handle: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {ICONS[handle] ?? FALLBACK}
    </svg>
  );
}

const FALLBACK = (
  <>
    <rect x="12" y="18" width="24" height="18" rx="2" />
    <path d="M24 18v18M12 24h24M24 18c-3-6-9-6-9-2s6 2 9 2c3 0 9 2 9-2s-6-4-9 2" />
  </>
);

const ICONS: Record<string, React.ReactNode> = {
  "christmas-ornament-set": (
    <>
      <circle cx="17" cy="29" r="9" />
      <circle cx="33" cy="33" r="7" />
      <path d="M14.5 18h5v2.5h-5zM30.8 24h4.4v2h-4.4z" />
      <path d="M17 18V8M33 24V12" />
      <path d="M8.5 27c5.5 2 11.5 2 17 0M26.3 31.5c4.5 1.5 9 1.5 13.4 0" />
    </>
  ),
};
