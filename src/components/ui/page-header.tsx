import type { ReactNode } from "react";

/**
 * The one header every inner page uses: a serif title in evergreen and an
 * optional one-line introduction. Left aligned, no label above it.
 */
export function PageHeader({ title, lede, children }: { title: string; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="max-w-3xl">
      <h1 className="type-h1 [overflow-wrap:anywhere]">{title}</h1>
      {lede && <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">{lede}</p>}
      {children}
    </header>
  );
}
