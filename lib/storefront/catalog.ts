import { getDb } from "@/lib/admin/db";
import {
  isProductCategory,
  products as staticProducts,
  type Product,
  type ProductCategory,
} from "@/app/lib/products";

const imageById = new Map(staticProducts.map((product) => [product.id, product.imageSrc]));

const categoryImage: Record<ProductCategory, string> = {
  Prescription: "/images/categories/Prescription.png",
  OTC: "/images/categories/OTC.png",
  Wellness: "/images/categories/Wellness.png",
  "First Aid": "/images/categories/FirstAid.png",
  "Baby Care": "/images/categories/BabyCare.png",
  "Personal Care": "/images/categories/Personal.png",
};

type StoreProductRow = {
  product_id: number;
  product_name: string;
  category: string | null;
  unit_price: number;
  stock_quantity: number;
  barcode: string | null;
  description: string | null;
};

function normalizeCategory(value: string | null): ProductCategory | null {
  const key = (value ?? "").trim().toLowerCase().replace(/[_]+/g, " ").replace(/\s+/g, " ");
  const aliases: Record<string, ProductCategory> = {
    prescription: "Prescription",
    otc: "OTC",
    wellness: "Wellness",
    "first aid": "First Aid",
    "first-aid": "First Aid",
    firstaid: "First Aid",
    "baby care": "Baby Care",
    "baby-care": "Baby Care",
    babycare: "Baby Care",
    "personal care": "Personal Care",
    "personal-care": "Personal Care",
    personalcare: "Personal Care",
  };
  const match = aliases[key];
  if (match) return match;
  return isProductCategory(value?.trim() ?? "") ? (value!.trim() as ProductCategory) : null;
}

function toStorefrontProduct(row: StoreProductRow): Product | null {
  const category = normalizeCategory(row.category);
  if (!category) return null;
  const barcode = row.barcode?.trim() ?? "";
  const id = barcode || `p-${row.product_id}`;
  return {
    id,
    name: row.product_name,
    price: Number(row.unit_price),
    imageSrc: imageById.get(id) ?? imageById.get(barcode) ?? categoryImage[category],
    category,
    description: row.description?.trim() || "Available at 301 EAST Drugstore.",
    stock: Math.max(0, Number(row.stock_quantity) || 0),
  };
}

export function listStorefrontProducts(): Product[] {
  try {
    const rows = getDb()
      .prepare(
        `SELECT product_id, product_name, category, unit_price, stock_quantity, barcode, description
         FROM PRODUCTS
         WHERE is_active = 1
         ORDER BY product_id DESC`,
      )
      .all() as StoreProductRow[];
    const products = rows
      .map(toStorefrontProduct)
      .filter((product): product is Product => Boolean(product));
    if (products.length > 0) return products;
  } catch (error) {
    console.error("Could not read the storefront catalog", error);
  }
  return staticProducts;
}

export function getStorefrontProduct(id: string) {
  return listStorefrontProducts().find((product) => product.id === id) ?? null;
}
