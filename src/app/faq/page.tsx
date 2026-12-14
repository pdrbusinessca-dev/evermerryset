import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { FaqList } from "@/components/content/faq";

const description = "Answers about prices, delivery, payment, returns and cancellations.";
export const metadata: Metadata = { title: "FAQ", description, ...pageSeo("/faq", "FAQ", description) };

export default function FaqPage() {
  return (
    <Container className="py-10 sm:py-16">
      <PageHeader title="Frequently asked questions" lede="Prices, delivery, payment, returns and how to reach us." />
      <div className="mt-10 max-w-3xl">
        <FaqList />
      </div>
    </Container>
  );
}
