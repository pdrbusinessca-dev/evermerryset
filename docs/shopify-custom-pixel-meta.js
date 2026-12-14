/* eslint-disable @typescript-eslint/no-unused-expressions -- Meta's official base code, pasted into Shopify unchanged. */
// EverMerry: Meta Purchase from Shopify's checkout (custom pixel).
//
// NOT INSTALLED, AND NOT NEEDED (13 Dec 2026): Shopify's Facebook & Instagram app already shares
// checkout events, Purchase included, to dataset 2312667409577361. Install this only if that app's
// data sharing is turned off; otherwise Purchase is counted twice.
//
// Where: Shopify Admin → Settings → Customer events → Add custom pixel → name it
// "EverMerry Meta Purchase" → paste this whole file → Save → Connect.
// Customer privacy: Permission "Required" → Marketing; Data sale "Data collected qualifies as data sale".
//
// What it does: on Shopify's thank-you page (checkout_completed, sent once per
// checkout by Shopify), it sends ONE Meta Purchase for the real order:
// order total, CAD, the numeric variant IDs and quantities, with event ID
// "order_<order id>" so a repeat can never be counted twice.
// It sends nothing unless the shopper accepted advertising cookies on
// evermerry.ca (the site records that on the cart as _em_ad_consent=granted).
// It sends no PageView and no InitiateCheckout: the site sends those.
//
// Do NOT also connect Pixel 2312667409577361 to the "Facebook & Instagram" sales
// channel's data sharing, or Purchase will be counted twice (see docs/META_SETUP.md).

const PIXEL_ID = "2312667409577361";

!function (f, b, e, v, n, t, s) {
  if (f.fbq) return; n = f.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
  };
  if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0";
  n.queue = []; t = b.createElement(e); t.async = !0;
  t.src = v; s = b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t, s);
}(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
fbq("set", "autoConfig", false, PIXEL_ID);
fbq("init", PIXEL_ID);

const numericId = (id) => String(id == null ? "" : id).split("/").pop();
const adConsent = (checkout) =>
  (checkout.attributes || []).some((a) => a && a.key === "_em_ad_consent" && a.value === "granted");

analytics.subscribe("checkout_completed", (event) => {
  const checkout = event && event.data && event.data.checkout;
  if (!checkout || !checkout.order || !checkout.order.id) return; // no confirmed order, no Purchase
  if (!adConsent(checkout)) return;

  const lines = checkout.lineItems || [];
  const orderId = numericId(checkout.order.id);
  fbq(
    "track",
    "Purchase",
    {
      currency: checkout.currencyCode || (checkout.totalPrice && checkout.totalPrice.currencyCode) || "CAD",
      value: Number((checkout.totalPrice && checkout.totalPrice.amount) || 0),
      content_type: "product",
      content_ids: lines.map((l) => numericId(l.variant && l.variant.id)),
      contents: lines.map((l) => ({
        id: numericId(l.variant && l.variant.id),
        quantity: l.quantity,
        item_price: Number((l.variant && l.variant.price && l.variant.price.amount) || 0),
      })),
      product_ids: lines.map((l) => numericId(l.variant && l.variant.product && l.variant.product.id)),
      num_items: lines.reduce((n, l) => n + (l.quantity || 0), 0),
      order_id: orderId,
    },
    { eventID: "order_" + orderId },
  );
});
