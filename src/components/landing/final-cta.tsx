import { formatPrice } from "@/lib/format";
import { ButtonLink } from "@/components/ui/button";

/** Final purchase call to action: solid background, no imagery. */
export function FinalCta({ fromCents }: { fromCents: number }) {
  return (
    <section aria-labelledby="final-title" className="border-t border-line/70 bg-snow">
      <div className="mx-auto flex max-w-(--container-site) flex-col items-start gap-6 px-5 py-16 sm:px-8 sm:py-24 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="final-title" className="type-h2">
            Make this Christmas special.
          </h2>
          <p className="mt-4 text-lg text-muted">The Premium Christmas Tree in 6 ft and 7 ft, from {formatPrice(fromCents)} CAD.</p>
        </div>
        <ButtonLink href="/#offer" className="shrink-0">
          Shop now
        </ButtonLink>
      </div>
    </section>
  );
}
