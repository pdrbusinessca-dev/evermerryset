import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { CartView } from "@/components/cart/cart-view";
import { PurchaseDisclosures } from "@/components/cart/purchase-disclosures";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <Container className="py-10 sm:py-16">
      <PageHeader title="Review your order" lede="You’re one step closer to bringing Christmas home. Check your tree, size and any extras, then continue to checkout." />
      <div className="mt-10">
        <CartView disclosures={<PurchaseDisclosures />} />
      </div>
    </Container>
  );
}
