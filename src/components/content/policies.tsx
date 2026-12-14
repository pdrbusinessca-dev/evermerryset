import Link from "next/link";
import type { ReactNode } from "react";
import { business, deliveryServices, policy, site } from "@/config/site";
import { estimateSentence, toronto } from "@/lib/delivery";
import { fact } from "@/components/ui/missing";
import { H2 } from "./policy-layout";

/*
 * DRAFT POLICY TEXT — for business-owner and legal review.
 * Framework references: Ontario Consumer Protection Act, 2002 (internet
 * agreements, ss. 37–40) — the Consumer Protection Act, 2023 has been passed
 * but was not in force when drafted; confirm which Act applies at launch.
 * PIPEDA for privacy; CASL for marketing email; Competition Act for pricing
 * and advertising representations.
 */

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="underline underline-offset-4">
    {children}
  </Link>
);

// The legal name is shown once confirmed; until then the business is identified by its operating name (never an invented name).
const supplier = (
  <>
    {business.legalName ? `${business.legalName}, operating as ${business.operatingName}` : business.operatingName}, {fact(business.address, "business address")}
  </>
);
const contact = (
  <>
    {fact(business.phone, "telephone")} ({fact(business.supportHours, "support hours")})
  </>
);
const estimates = site.delivery.map(estimateSentence).join("; ");
const statutory = (
  <p>
    Nothing in this policy limits any right you have under the Ontario <em>Consumer Protection Act, 2002</em> or other
    applicable consumer protection law, and those rights apply in addition to this policy.
  </p>
);

export type PolicyPage = { title: string; description: string; body: ReactNode };

export const policies: Record<string, PolicyPage> = {
  shipping: {
    title: "Shipping policy",
    description: "Same-day delivery in Toronto, delivery estimates, delivery areas, fees and what happens if something goes wrong.",
    body: (
      <>
        <H2>Estimated delivery</H2>
        <p>{estimates}. These are estimates measured in calendar days and are not guaranteed delivery dates.</p>
        {policy.processingTime && (
          <p>Processing time is how long we take to prepare your order before it is dispatched: {policy.processingTime}.</p>
        )}
        <H2>Where we deliver</H2>
        <p>
          {policy.deliveryAreas
            ? `Delivery areas: ${policy.deliveryAreas}.`
            : <>Enter your postal code in the <A href="/delivery">delivery checker</A> to see whether we deliver to your address and the estimated time. If your area isn&apos;t listed, contact us and we&apos;ll confirm.</>}
          {policy.shippingOrigin && ` Orders ship from ${policy.shippingOrigin}.`}
        </p>
        <H2>Shipping fees</H2>
        <p>{fact(policy.shippingFees, "shipping fees")}. The exact shipping charge for your order is shown at checkout before you pay.</p>
        <H2>Same-day delivery</H2>
        <p>
          Same-day delivery may be available to eligible {deliveryServices.sameDay.region} addresses for orders placed before {deliveryServices.sameDay.cutoffLabel} (Toronto
          time), {deliveryServices.sameDay.conditions}. Orders placed after {deliveryServices.sameDay.cutoffLabel} are estimated to arrive within{" "}
          {toronto?.sameDay ? toronto.withinDays : 2} calendar days. Same-day delivery is not offered outside {deliveryServices.sameDay.region}.
        </p>
        {(policy.carriers || policy.tracking) && (
          <>
            <H2>Carriers and tracking</H2>
            <p>
              {policy.carriers && `Delivery providers: ${policy.carriers}. `}
              {policy.tracking && `Tracking: ${policy.tracking}.`}
            </p>
          </>
        )}
        <H2>Incorrect addresses and failed delivery</H2>
        <p>
          Please check your address at checkout.{" "}
          {policy.failedDelivery
            ? `If a delivery attempt fails or the address is incorrect: ${policy.failedDelivery}.`
            : <>If a delivery attempt fails or you notice a mistake in your address, contact us at {contact} as soon as possible so we can help.</>}
        </p>
        <H2>Delays, damaged or lost shipments</H2>
        <p>
          If your order is delayed, arrives damaged, or appears lost, contact us at {contact} with your order number. Where goods are not delivered
          within 30 days after the delivery date specified (or, if none was specified, within 30 days of the agreement), Ontario law may give
          you the right to cancel before delivery.
        </p>
        {statutory}
      </>
    ),
  },

  returns: {
    title: "Returns and refund policy",
    description: "How to request a return or refund, and what applies to damaged, incorrect or missing items.",
    body: (
      <>
        <H2>Return window and eligibility</H2>
        <p>
          Return window: {fact(policy.returnWindow, "return window")}. Condition required: {fact(policy.returnCondition, "return condition requirements")}.
        </p>
        <p>Items that cannot be returned: {fact(policy.nonReturnable, "non-returnable items, if any")}.</p>
        <H2>How to request a return</H2>
        <p>Contact us at {contact} with your order number and the reason for the return. We will reply with the next steps.</p>
        <H2>Damaged, incorrect or missing items</H2>
        <p>
          If an item arrives damaged, is not what you ordered, or is missing from your order, contact us at {contact} as soon as possible with your
          order number and, where possible, photos.
        </p>
        <H2>Refunds</H2>
        <p>
          Refund method: {fact(policy.refundMethod, "refund method")}. Refund timing: {fact(policy.refundTiming, "refund processing time")}.
        </p>
        <H2>Return shipping</H2>
        <p>{fact(policy.returnShippingCost, "who pays return shipping")}.</p>
        {statutory}
      </>
    ),
  },

  cancellation: {
    title: "Cancellation policy",
    description: "How to cancel an order before or after dispatch, and your rights under Ontario law.",
    body: (
      <>
        <H2>Cancelling before dispatch</H2>
        <p>
          To cancel, contact us at {contact} with your order number. Cancellation window: {fact(policy.cancellationWindow, "cancellation window")}.
          If we cancel your order before dispatch, you receive a full refund of the amount paid.
        </p>
        <H2>Orders already dispatched</H2>
        <p>
          Once an order has been dispatched, it is handled under our <A href="/policies/returns">returns and refund policy</A>.
        </p>
        <H2>Your cancellation rights under Ontario law</H2>
        <p>
          For online purchases, the Ontario <em>Consumer Protection Act, 2002</em> may allow you to cancel in certain situations, including if
          required information was not disclosed to you before you ordered, if you did not receive a copy of your agreement as required, or if your
          goods are not delivered within 30 days after the specified delivery date (or within 30 days of the agreement if no date was specified).
          These rights apply regardless of anything in this policy.
        </p>
        <H2>Refunds after cancellation</H2>
        <p>Refunds are issued to {fact(policy.refundMethod, "refund method")} within {fact(policy.refundTiming, "refund processing time")}.</p>
      </>
    ),
  },

  "purchase-terms": {
    title: "Product information and purchase terms",
    description: "How product information, prices, availability and orders work on EverMerry.",
    body: (
      <>
        <H2>Seller</H2>
        <p>{supplier}. Contact: {contact}.</p>
        <H2>Product information</H2>
        <p>
          We describe our products as accurately as we can. Specifications not yet confirmed are marked on the product page. Product photos show
          the actual product once available.
        </p>
        <H2>Prices</H2>
        <p>
          Prices are in Canadian dollars (CAD). Taxes: {fact(policy.taxesIncluded, "tax treatment")}. Shipping fees:{" "}
          {fact(policy.shippingFees, "shipping fees")}. Your total, with shipping and taxes itemized, is shown at checkout before you pay.
        </p>
        <H2>Availability</H2>
        <p>Products are subject to availability. If an item becomes unavailable after you order, we will contact you and refund any amount paid for it.</p>
        <H2>Placing an order</H2>
        <p>
          You can review your cart, change quantities and remove items before checkout, and review and correct your details at checkout before
          confirming payment. Order acceptance: {fact(policy.orderAcceptance, "when an order is accepted")}. A copy of your order is sent to the
          email address you provide at checkout.
        </p>
        <H2>Payment</H2>
        <p>
          Payment is processed by Shopify on its hosted checkout. EverMerry does not receive or store your full card details. Accepted methods:{" "}
          {fact(policy.paymentMethods, "payment methods")}.
        </p>
        <H2>Delivery, cancellation and returns</H2>
        <p>
          See the <A href="/policies/shipping">shipping policy</A>, <A href="/policies/cancellation">cancellation policy</A> and{" "}
          <A href="/policies/returns">returns and refund policy</A>.
        </p>
        {statutory}
      </>
    ),
  },

  terms: {
    title: "Terms and conditions",
    description: "The terms that apply when you use evermerry.ca and buy from EverMerry.",
    body: (
      <>
        <H2>Who we are</H2>
        <p>
          {site.domain} is operated by {supplier}. Contact: {contact}.
        </p>
        <H2>Products, pricing and taxes</H2>
        <p>
          Product descriptions, prices, taxes, shipping charges, availability and order acceptance are described in our{" "}
          <A href="/policies/purchase-terms">product information and purchase terms</A>. Prices are in CAD. If a price is displayed in error, we will
          contact you before processing the order and you may choose to cancel.
        </p>
        <H2>Ordering and payment</H2>
        <p>Orders are completed on Shopify&apos;s hosted checkout. Payment card details are handled by Shopify and its payment providers, not by EverMerry.</p>
        <H2>Delivery</H2>
        <p>
          Estimated delivery times are set out in our <A href="/policies/shipping">shipping policy</A>. They are estimates, not guarantees.
        </p>
        <H2>Cancellations, returns and refunds</H2>
        <p>
          See our <A href="/policies/cancellation">cancellation policy</A> and <A href="/policies/returns">returns and refund policy</A>.
        </p>
        <H2>Your responsibilities</H2>
        <p>Please provide accurate contact and delivery information and use the website lawfully.</p>
        <H2>Your legal rights</H2>
        <p>
          These terms do not exclude or limit any right or remedy you have under the Ontario <em>Consumer Protection Act, 2002</em> or any other
          law that cannot be excluded by agreement.
        </p>
        <H2>Privacy</H2>
        <p>
          See our <A href="/policies/privacy">privacy policy</A> and <A href="/policies/cookies">cookie policy</A>.
        </p>
        <H2>Changes to these terms</H2>
        <p>We may update these terms. The version in effect when you place an order applies to that order.</p>
        <H2>Governing law</H2>
        <p>These terms are governed by the laws of Ontario and the federal laws of Canada that apply there.</p>
      </>
    ),
  },

  privacy: {
    title: "Privacy policy",
    description: "What personal information EverMerry collects, why, who processes it and your choices.",
    body: (
      <>
        <H2>Who is responsible</H2>
        <p>
          {supplier} is responsible for personal information collected through {site.domain}. Privacy contact:{" "}
          {fact(business.privacyContact, "privacy contact")}.
        </p>
        <H2>Information needed to process your order</H2>
        <p>
          When you place an order we collect your name, email, delivery and billing address, phone number if you provide it, and order details.
          We use this to process, deliver and support your order, and to meet legal and accounting obligations. This is required to sell to you.
        </p>
        <H2>Payment</H2>
        <p>
          Payment is processed by Shopify on its hosted checkout. EverMerry does not receive or store your full payment card number. Shopify&apos;s
          handling of your information is described in Shopify&apos;s own privacy policy.
        </p>
        <H2>Information stored in your browser</H2>
        <p>
          Your cart and your cookie choices are stored in your browser so the store works. See the <A href="/policies/cookies">cookie policy</A>.
        </p>
        <H2>Optional advertising measurement (Meta)</H2>
        <p>
          Only if you allow advertising cookies, we use the Meta Pixel and Meta Conversions API to measure visits, add-to-cart actions, checkouts and
          purchases that come from our Facebook and Instagram ads. This can include your IP address, browser information, Meta cookie identifiers,
          and for purchases, a hashed (encoded) version of your email and phone. Meta processes this as described in its own policies. You can
          change this choice at any time using &ldquo;Cookie preferences&rdquo; in the footer. Declining does not affect your ability to shop.
        </p>
        <H2>Analytics</H2>
        <p>No analytics tool is currently active. If one is added, it will run only with your consent and this policy will be updated.</p>
        <H2>Marketing email</H2>
        <p>
          We do not currently send marketing email. If we offer it, we will only send it with your consent, identify ourselves, and include an
          unsubscribe link in every message. Order confirmations and other transactional messages are separate.
        </p>
        <H2>Service providers</H2>
        <p>
          We use service providers to run the store, including Shopify (store, checkout and payments), our website host, delivery providers (
          {fact(policy.carriers, "delivery providers")}) and, with your consent, Meta. They receive only the information needed for their service.
          Some providers may process information outside Canada.
        </p>
        <H2>Retention and safeguards</H2>
        <p>
          We keep personal information only as long as needed for the purposes above and legal requirements: {fact(policy.dataRetention, "retention periods")}.
          We use reasonable safeguards appropriate to the sensitivity of the information.
        </p>
        <H2>Your rights</H2>
        <p>
          You may ask to access or correct your personal information, ask questions about how it is handled, and withdraw consent to optional uses.
          Send requests to {fact(business.privacyContact, "privacy contact")}. If you are not satisfied with our response, you may contact the
          Office of the Privacy Commissioner of Canada.
        </p>
        <H2>Changes</H2>
        <p>We will post any changes to this policy on this page with a new effective date.</p>
      </>
    ),
  },

  cookies: {
    title: "Cookie policy",
    description: "The cookies and browser storage EverMerry uses and how to change your choices.",
    body: (
      <>
        <p>You can change your choices at any time with &ldquo;Cookie preferences&rdquo; in the footer.</p>
        <H2>Essential (always on)</H2>
        <ul className="list-disc pl-5">
          <li>
            <code>em_cart_v1</code> (browser storage): your cart contents.
          </li>
          <li>
            <code>em_consent_v1</code> (browser storage): your cookie choices.
          </li>
          <li>Shopify sets its own cookies on its checkout pages to process your order.</li>
        </ul>
        <H2>Analytics (optional)</H2>
        <p>No analytics tool is currently active.</p>
        <H2>Advertising (optional)</H2>
        <ul className="list-disc pl-5">
          <li>
            Meta Pixel (<code>_fbp</code>, <code>_fbc</code>): measures visits and actions from Facebook and Instagram ads. Set only after you accept
            advertising cookies.
          </li>
        </ul>
        <p>
          See the <A href="/policies/privacy">privacy policy</A> for how this information is used.
        </p>
      </>
    ),
  },
};
