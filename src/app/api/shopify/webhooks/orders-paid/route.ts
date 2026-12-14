import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sendCapiEvent, sha256 } from "@/lib/analytics/capi";

/**
 * Shopify `orders/paid` webhook → Meta Purchase (Conversions API).
 * This is the ONLY place a Purchase event is sent, and only:
 *  1. after Shopify's HMAC signature is verified (a genuine, paid order), and
 *  2. when the shopper granted advertising consent on this site (recorded as
 *     the hidden cart attribute `_em_ad_consent` at checkout creation).
 */
const secret = process.env.SHOPIFY_WEBHOOK_SECRET;

type Order = {
  id: number;
  total_price: string;
  currency: string;
  email?: string;
  phone?: string;
  processed_at?: string;
  note_attributes?: { name: string; value: string }[];
  line_items: { variant_id: number | null; quantity: number }[];
  browser_ip?: string;
  client_details?: { user_agent?: string };
};

function verify(raw: string, hmacHeader: string | null): boolean {
  if (!secret || !hmacHeader) return false;
  const digest = createHmac("sha256", secret).update(raw, "utf8").digest();
  const given = Buffer.from(hmacHeader, "base64");
  return given.length === digest.length && timingSafeEqual(given, digest);
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verify(raw, req.headers.get("x-shopify-hmac-sha256"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const order = JSON.parse(raw) as Order;
  const attrs = new Map((order.note_attributes ?? []).map((a) => [a.name, a.value]));
  if (attrs.get("_em_ad_consent") !== "granted" || order.currency !== "CAD") {
    return new NextResponse(null, { status: 200 });
  }

  await sendCapiEvent({
    name: "Purchase",
    eventId: `order_${order.id}`,
    eventTime: order.processed_at ? Math.floor(Date.parse(order.processed_at) / 1000) : undefined,
    value: parseFloat(order.total_price),
    orderId: String(order.id),
    contentIds: order.line_items
      .filter((l) => l.variant_id)
      .map((l) => `gid://shopify/ProductVariant/${l.variant_id}`),
    numItems: order.line_items.reduce((n, l) => n + l.quantity, 0),
    user: {
      ip: order.browser_ip,
      userAgent: order.client_details?.user_agent,
      fbp: attrs.get("_fbp"),
      fbc: attrs.get("_fbc"),
      em: order.email ? sha256(order.email) : undefined,
      ph: order.phone ? sha256(order.phone.replace(/[^0-9]/g, "")) : undefined,
    },
  });
  return new NextResponse(null, { status: 200 });
}
