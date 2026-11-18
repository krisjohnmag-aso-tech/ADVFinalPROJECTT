import { products as rawProducts } from "../../data/products";

export const PRODUCT_CATEGORIES = [
  "Prescription",
  "OTC",
  "Wellness",
  "First Aid",
  "Baby Care",
  "Personal Care",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export function isProductCategory(value: string): value is ProductCategory {
  return (PRODUCT_CATEGORIES as readonly string[]).includes(value);
}

export type Product = {
  id: string;
  name: string;
  price: number;
  imageSrc: string;
  category: ProductCategory;
  description: string;
  stock: number;
};

export const products: Product[] = (rawProducts as Array<{
  id: string;
  name: string;
  price: number;
  image: string;
  category: Product["category"];
  description: string;
}>).map((p) => ({
  id: p.id,
  name: p.name,
  price: p.price,
  imageSrc: p.image,
  category: p.category,
  description: p.description,
  stock: 24,
}));

export function getProductById(id: string) {
  return products.find((p) => p.id === id) ?? null;
}

