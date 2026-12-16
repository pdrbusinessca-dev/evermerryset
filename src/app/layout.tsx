import type { Metadata, Viewport } from "next";
import { site } from "@/config/site";
import { HOME_DESCRIPTION, HOME_TITLE, pageSeo } from "@/lib/seo";
import { commerce, isCheckoutEnabled } from "@/lib/commerce";
import { SiteHeader } from "@/components/layout/site-header";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { CatalogProvider } from "@/components/providers/catalog-provider";
import { ConsentManager } from "@/components/consent/consent-manager";
import { WhatsAppWidget } from "@/components/support/whatsapp-widget";
import { FirstOrderOffer } from "@/components/marketing/first-order-offer";
import { firstOrderOffer } from "@/config/site";
import { MetaPixel } from "@/components/analytics/meta-pixel";
import { MotionProvider } from "@/components/motion/motion-provider";
import { CartDrawer } from "@/components/cart/cart-drawer";
import "./globals.css";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(site.url),
    title: { default: HOME_TITLE, template: `%s | ${site.name}` },
    description: HOME_DESCRIPTION,
    // Meta Business Manager domain verification (owner, 13 Dec 2026). Rendered server-side in <head>.
    other: { "facebook-domain-verification": "lr8qwpnuzapj5qzpm2zp42x5d027nf" },
    ...pageSeo(null),
  };
}

export const viewport: Viewport = { themeColor: "#011507" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const products = await commerce.getProducts();

  return (
    <html lang="en-CA" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:bg-paper focus:p-3">
          Skip to content
        </a>
        <MotionProvider>
        <CatalogProvider products={products} checkoutEnabled={isCheckoutEnabled()}>
          <AnnouncementBar />
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <CartDrawer />
          <ConsentManager />
          <WhatsAppWidget />
          {/* Off until the code is verified in Shopify (see firstOrderOffer in config/site.ts). */}
          {firstOrderOffer.verifiedInShopify && <FirstOrderOffer />}
          <MetaPixel />
        </CatalogProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
