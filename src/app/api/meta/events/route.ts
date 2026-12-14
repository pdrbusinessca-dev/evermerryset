import { NextResponse, type NextRequest } from "next/server";
import { capiConfigured, sendCapiEvent } from "@/lib/analytics/capi";
import { BROWSER_EVENTS, type MetaEventPayload } from "@/lib/analytics/meta";

/**
 * Browser → Conversions API relay for PageView, ViewContent, AddToCart and
 * InitiateCheckout. The browser only calls this after advertising consent.
 * Purchase is rejected here; it comes only from the Shopify webhook.
 */
export async function POST(req: NextRequest) {
  if (!capiConfigured) return new NextResponse(null, { status: 204 });

  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.nextUrl.host) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let p: MetaEventPayload;
  try {
    p = (await req.json()) as MetaEventPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!BROWSER_EVENTS.includes(p.name) || typeof p.eventId !== "string" || p.eventId.length > 64) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }
  const value = typeof p.value === "number" && p.value >= 0 && p.value < 100000 ? p.value : undefined;

  await sendCapiEvent({
    name: p.name,
    eventId: p.eventId,
    sourceUrl: typeof p.url === "string" ? p.url.slice(0, 500) : undefined,
    value,
    contentIds: Array.isArray(p.contentIds) ? p.contentIds.slice(0, 50).map(String) : undefined,
    numItems: typeof p.numItems === "number" ? p.numItems : undefined,
    user: {
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
      userAgent: req.headers.get("user-agent") ?? undefined,
      fbp: req.cookies.get("_fbp")?.value,
      fbc: req.cookies.get("_fbc")?.value,
    },
  });
  return new NextResponse(null, { status: 204 });
}
