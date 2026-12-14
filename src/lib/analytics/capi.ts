import "server-only";
import { createHash } from "node:crypto";
import { DEFAULT_META_PIXEL_ID, type MetaEventName } from "./meta";

/**
 * Meta Conversions API sender. Server-only: META_CONVERSIONS_API_ACCESS_TOKEN must never
 * be exposed to the browser. No-ops when not configured.
 */
const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || DEFAULT_META_PIXEL_ID;
// Either name works; META_CONVERSIONS_API_ACCESS_TOKEN is the documented one.
const accessToken = process.env.META_CONVERSIONS_API_ACCESS_TOKEN ?? process.env.META_CAPI_ACCESS_TOKEN;
const testEventCode = process.env.META_TEST_EVENT_CODE;
const graphVersion = process.env.META_GRAPH_API_VERSION ?? "v24.0";

// Off unless separately authorized: the token alone does not switch it on (owner, 13 Dec 2026).
export const capiConfigured = process.env.META_CAPI_ENABLED === "true" && Boolean(pixelId && accessToken);

export const sha256 = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

export type CapiEvent = {
  name: MetaEventName;
  eventId: string;
  eventTime?: number;
  sourceUrl?: string;
  value?: number;
  contentIds?: string[];
  numItems?: number;
  orderId?: string;
  user: {
    ip?: string;
    userAgent?: string;
    fbp?: string;
    fbc?: string;
    /** Already SHA-256 hashed. */
    em?: string;
    ph?: string;
  };
};

export async function sendCapiEvent(e: CapiEvent): Promise<{ sent: boolean }> {
  if (!capiConfigured) return { sent: false };
  const body = {
    data: [
      {
        event_name: e.name,
        event_id: e.eventId,
        event_time: e.eventTime ?? Math.floor(Date.now() / 1000),
        action_source: "website",
        event_source_url: e.sourceUrl,
        user_data: {
          client_ip_address: e.user.ip,
          client_user_agent: e.user.userAgent,
          fbp: e.user.fbp,
          fbc: e.user.fbc,
          em: e.user.em ? [e.user.em] : undefined,
          ph: e.user.ph ? [e.user.ph] : undefined,
        },
        custom_data:
          e.name === "PageView"
            ? undefined
            : {
                currency: "CAD",
                value: e.value,
                content_ids: e.contentIds,
                content_type: "product",
                num_items: e.numItems,
                order_id: e.orderId,
              },
      },
    ],
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
    access_token: accessToken,
  };
  const res = await fetch(`https://graph.facebook.com/${graphVersion}/${pixelId}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) console.error("Meta CAPI error", res.status, await res.text().catch(() => ""));
  return { sent: res.ok };
}
