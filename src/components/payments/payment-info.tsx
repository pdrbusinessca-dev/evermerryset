import Image from "next/image";

/**
 * Payment reassurance under Add to cart. The Shop Pay badge (Shopify's own
 * payment icon, unaltered) and its line show ONLY when the real Shopify
 * checkout reports Shop Pay as enabled.
 */
export function PaymentInfo({ shopPay, checkout }: { shopPay: boolean; checkout: boolean }) {
  if (!checkout) return null; // no live checkout: promise nothing about payment
  return (
    <div className="flex items-center gap-3 text-sm text-muted" data-testid="payment-info" data-shop-pay={shopPay}>
      <svg viewBox="0 0 20 20" aria-hidden className="size-4 shrink-0 text-pine" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="9" width="12" height="8" rx="1.5" />
        <path d="M7 9V6.5a3 3 0 016 0V9" />
      </svg>
      <p>
        Fast, secure and convenient checkout.
        {shopPay && <span className="block text-pine">Checkout securely with Shop Pay.</span>}
      </p>
      {shopPay && <Image src="/images/payments/shop-pay.svg" alt="Shop Pay" width={38} height={24} className="ml-auto h-6 w-[38px] shrink-0" />}
    </div>
  );
}
