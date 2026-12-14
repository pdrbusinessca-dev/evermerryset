"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { metaPixelId } from "@/lib/analytics/meta";
import { setMetaConsent, trackMeta } from "@/lib/analytics/meta-client";
import { useConsent } from "@/lib/consent";

/** Last page a PageView was sent for (module scope: survives re-renders and React's development double effects). */
let lastPageView: string | null = null;

/**
 * Meta Pixel for every page (mounted once in the root layout). Nothing loads
 * until the visitor accepts advertising cookies. Then: the base code and
 * `init` once, a PageView for the page, and one PageView per client-side
 * navigation (Next.js route change), never two for the same page view.
 * No <noscript> image: it would send PageView without consent.
 */
export function MetaPixel() {
  const consent = useConsent();
  const pathname = usePathname();
  const enabled = Boolean(metaPixelId && consent?.advertising);
  const wasEnabled = useRef(false);

  useEffect(() => {
    if (wasEnabled.current && !enabled) setMetaConsent(false);
    if (!wasEnabled.current && enabled && lastPageView !== null) setMetaConsent(true);
    wasEnabled.current = enabled;
    if (!enabled || lastPageView === pathname) return;
    lastPageView = pathname;
    trackMeta("PageView");
  }, [enabled, pathname]);

  return null;
}
