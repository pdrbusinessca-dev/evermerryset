import Link from "next/link";
import { business, policy } from "@/config/site";
import { fact } from "@/components/ui/missing";
import { DeliveryEstimates } from "@/components/content/delivery-estimates";

/**
 * Pre-purchase disclosures shown before the customer leaves for checkout
 * (supplier identity, delivery, charges, terms). Requires legal review;
 * its presence alone does not establish compliance.
 */
export function PurchaseDisclosures() {
  const link = "underline underline-offset-4";
  return (
    <section aria-labelledby="before-heading" className="flex flex-col gap-5 text-sm">
      <h2 id="before-heading" className="text-base font-bold">
        Before you order
      </h2>
      <div>
        <p className="font-semibold">Seller</p>
        <p>
          {business.legalName ? `${business.legalName}, operating as ${business.operatingName}` : business.operatingName}
        </p>
        <p>Storage location (not a pickup or returns address): {fact(business.address, "business address")}</p>
        <p>
          Telephone: {fact(business.phone, "telephone")}
        </p>
      </div>
      <div>
        <p className="mb-2 font-semibold">Delivery</p>
        <DeliveryEstimates compact />
        {policy.processingTime && <p className="mt-2">Processing time before dispatch: {policy.processingTime}</p>}
      </div>
      <div>
        <p className="font-semibold">Charges</p>
        {policy.shippingFees && <p>Shipping fees: {policy.shippingFees}.</p>}
        <p>Taxes: {policy.taxesIncluded ? `${policy.taxesIncluded}. ` : ""}Applicable taxes are itemized at checkout before you pay.</p>
        {policy.paymentMethods && <p>Payment methods: {policy.paymentMethods}</p>}
      </div>
      <p>
        Please read the{" "}
        <Link href="/policies/terms" className={link}>terms</Link>,{" "}
        <Link href="/policies/purchase-terms" className={link}>purchase terms</Link>,{" "}
        <Link href="/policies/shipping" className={link}>shipping policy</Link>,{" "}
        <Link href="/policies/returns" className={link}>returns and refunds</Link> and{" "}
        <Link href="/policies/cancellation" className={link}>cancellation policy</Link> before ordering. You can review and
        correct your order at checkout before you confirm payment.
      </p>
    </section>
  );
}
