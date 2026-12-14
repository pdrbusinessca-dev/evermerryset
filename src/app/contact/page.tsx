import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { business, phoneHref, storageLocation, whatsapp, whatsappUrl } from "@/config/site";
import { WhatsAppIcon } from "@/components/support/whatsapp-icon";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { fact } from "@/components/ui/missing";

const description = "How to reach EverMerry by telephone, with our storage location and support hours.";
export const metadata: Metadata = { title: "Contact", description, ...pageSeo("/contact", "Contact", description) };

/**
 * Contact details as confirmed by the owner (Dec 2026). No email is shown by
 * the owner's decision; the legal business name is pending and not displayed.
 */
export default function ContactPage() {
  const rows: [string, React.ReactNode, string][] = [
    ["Business", business.operatingName, "business"],
    [
      storageLocation.label,
      <>
        {business.address}
        <span className="mt-1 block text-sm text-muted">{storageLocation.note}</span>
        <span className="mt-1 block text-sm text-muted">
          {storageLocation.phoneLabel}: {storageLocation.phone}.{" "}
          <a href={storageLocation.mapsUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            View on Google Maps
          </a>
        </span>
      </>,
      "address",
    ],
    [
      "Telephone",
      business.phone ? (
        <a href={phoneHref} className="inline-flex min-h-11 items-center font-semibold text-pine underline decoration-candle decoration-1 underline-offset-4 hover:decoration-2">
          {business.phone}
        </a>
      ) : (
        fact(null, "telephone")
      ),
      "telephone",
    ],
    ["Support hours", fact(business.supportHours, "support hours"), "hours"],
  ];
  return (
    <Container className="py-12 sm:py-20">
      <div className="max-w-2xl">
        <PageHeader
          title="We're Here to Help"
          lede="Have a question about your Christmas tree, an order or delivery? We're here to make your EverMerry shopping experience simple and enjoyable."
        />
        <dl className="glass mt-10 divide-y divide-line/70 rounded-[1.75rem] px-5 sm:px-7" data-testid="contact-details">
          {rows.map(([k, v, id]) => (
            <div key={k} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6" data-contact={id}>
              <dt className="text-sm font-semibold text-muted">{k}</dt>
              <dd className="text-pine">{v}</dd>
            </div>
          ))}
        </dl>
        <section
          aria-labelledby="whatsapp-title"
          className="mt-8 rounded-[1.75rem] bg-pine px-6 py-7 text-snow shadow-[inset_0_0_0_1px_rgb(231_178_78/0.35),0_24px_48px_-32px_rgb(14_36_29/0.7)] sm:px-8"
          data-testid="contact-whatsapp"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-white/10 text-white">
              <WhatsAppIcon className="size-6" />
            </span>
            <h2 id="whatsapp-title" className="text-[1.5rem] font-semibold tracking-[-0.02em]">
              Prefer WhatsApp?
            </h2>
          </div>
          <p className="mt-3 max-w-[52ch] leading-relaxed text-snow/90">
            We&apos;re just a message away. Have a question about our Christmas trees, delivery, or your order? Get in touch with us directly on WhatsApp.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-snow px-6 font-semibold text-pine shadow-[0_8px_20px_-10px_rgb(0_0_0/0.5)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_26px_-12px_rgb(0_0_0/0.55)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle"
              data-testid="contact-whatsapp-cta"
            >
              <WhatsAppIcon className="size-5" />
              Chat with Us on WhatsApp
              <span className="sr-only"> (opens WhatsApp in a new tab)</span>
            </a>
            <span className="text-snow/85">
              WhatsApp: <span className="font-semibold tabular-nums text-snow">{whatsapp.display}</span>
            </span>
          </div>
        </section>
        <p className="mt-8 border-l-2 border-candle pl-4 text-muted" data-testid="order-support">
          For questions about an order, please include your order number so we can assist you more efficiently.
        </p>
      </div>
    </Container>
  );
}
