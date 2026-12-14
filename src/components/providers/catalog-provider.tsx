"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Product, Variant } from "@/lib/commerce/types";
import { setCartMode } from "@/lib/cart";

type Catalog = { products: Product[]; checkoutEnabled: boolean };
const CatalogContext = createContext<Catalog>({ products: [], checkoutEnabled: false });

export function CatalogProvider({ children, ...value }: Catalog & { children: ReactNode }) {
  // Shopify configured on the server → the real Shopify cart; otherwise the browser-only cart.
  // (Cart actions read this; components read the same flag from this context.)
  if (typeof window !== "undefined") setCartMode(value.checkoutEnabled ? "shopify" : "local");
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext);

export function findVariant(products: Product[], variantId: string): { product: Product; variant: Variant } | null {
  for (const product of products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) return { product, variant };
  }
  return null;
}
