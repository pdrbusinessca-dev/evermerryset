"use client";
import { readConsent } from "@/lib/consent";
import { capiRelayEnabled, metaContentId, metaPixelId, type BrowserEvent, type MetaContent, type MetaEventData, type MetaEventPayload } from "./meta";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[][]; loaded?: boolean; version?: string; push?: unknown };
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    __emMetaPixelInit?: string;
  }
}

export function newEventId(): string {
  return crypto.randomUUID();
}

export function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.split("=")[1];
}

/**
 * Meta's official base code (fbevents.js, loaded async so it never blocks
 * rendering), run once, and `init` called exactly once for the Pixel ID.
 * Automatic event detection is turned off so only the events below are sent.
 * Called only after advertising consent.
 */
function ensurePixel(): Fbq | null {
  if (!metaPixelId) return null;
  const w = window;
  if (!w.fbq) {
    const n = function (...args: unknown[]) {
      if (n.callMethod) n.callMethod(...args);
      else n.queue!.push(args);
    } as Fbq;
    w.fbq = n;
    if (!w._fbq) w._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    const t = document.createElement("script");
    t.async = true;
    t.src = "https://connect.facebook.net/en_US/fbevents.js";
    const s = document.getElementsByTagName("script")[0];
    if (s?.parentNode) s.parentNode.insertBefore(t, s);
    else document.head.appendChild(t);
  }
  if (w.__emMetaPixelInit !== metaPixelId) {
    w.fbq("set", "autoConfig", false, metaPixelId);
    w.fbq("init", metaPixelId);
    w.__emMetaPixelInit = metaPixelId;
  }
  return w.fbq;
}

/** Tells an already-loaded Pixel that consent was withdrawn or given again. */
export function setMetaConsent(granted: boolean) {
  if (window.fbq && window.__emMetaPixelInit) window.fbq("consent", granted ? "grant" : "revoke");
}

/** Line items → Meta `contents` (numeric Shopify variant IDs, CAD prices). */
export function metaContents(lines: { variantId: string; quantity: number; priceCents: number }[]): MetaContent[] {
  return lines.map((l) => ({ id: metaContentId(l.variantId), quantity: l.quantity, item_price: l.priceCents / 100 }));
}

/**
 * Sends one standard event to the Meta Pixel. Does nothing without a Pixel ID
 * or without advertising consent. Returns the event ID (shared with the
 * Conversions API relay only if that is separately enabled).
 */
export function trackMeta(name: BrowserEvent, data: MetaEventData = {}, eventId: string = newEventId()): string {
  if (!metaPixelId || !readConsent()?.advertising) return eventId;
  const fbq = ensurePixel();
  if (!fbq) return eventId;

  const params =
    name === "PageView"
      ? {}
      : Object.fromEntries(
          Object.entries({
            currency: "CAD",
            value: data.value,
            content_ids: data.contentIds,
            content_type: "product",
            content_name: data.contentName,
            contents: data.contents,
            num_items: data.numItems,
            product_ids: data.productIds,
          }).filter(([, v]) => v !== undefined),
        );
  fbq("track", name, params, { eventID: eventId });

  if (capiRelayEnabled) {
    const payload: MetaEventPayload = { name, eventId, url: window.location.href, ...data };
    void fetch("/api/meta/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }
  return eventId;
}
