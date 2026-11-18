"use client";

import { createContext, useContext, useMemo } from "react";
import type { Product } from "../lib/products";

type CatalogContextValue = {
  products: Product[];
  getProductById: (id: string) => Product | null;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({
  products,
  children,
}: {
  products: Product[];
  children: React.ReactNode;
}) {
  const value = useMemo<CatalogContextValue>(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    return {
      products,
      getProductById: (id: string) => byId.get(id) ?? null,
    };
  }, [products]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used within CatalogProvider");
  return ctx;
}
