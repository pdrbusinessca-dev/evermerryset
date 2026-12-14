import type { ReactNode } from "react";
import { policy } from "@/config/site";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";

/** Shared wrapper for policy pages, with a visible draft notice. */
export function PolicyLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Container className="py-10 sm:py-16">
      <article className="max-w-[70ch]">
        <PageHeader title={title}>
          {policy.policyEffectiveDate && <p className="mt-3 text-sm text-muted">Effective date: {policy.policyEffectiveDate}</p>}
        </PageHeader>
        <p role="note" className="glass mt-6 rounded-2xl border-l-4! border-l-holly! p-4 text-sm">
          Draft for business and legal review. This policy is not final and has not been confirmed as legally compliant.
        </p>
        <div className="policy mt-8 flex flex-col gap-4 leading-relaxed">{children}</div>
      </article>
    </Container>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="type-h3 mt-8">{children}</h2>;
}
