"use client";

import { usePathname, useRouter } from "next/navigation";
import type { Product } from "../../lib/products";
import { useCart } from "../../cart/CartProvider";
import { useAuth } from "../../auth/AuthProvider";

export function AddToCartButton({
  product,
  className,
  variant = "text",
}: {
  product: Product;
  className?: string;
  variant?: "text" | "icon";
}) {
  const { add } = useCart();
  const { user, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || "/products";

  if (product.stock <= 0) {
    return (
      <button
        type="button"
        disabled
        className={[
          "inline-flex cursor-not-allowed items-center justify-center bg-slate-200 font-semibold text-slate-500",
          variant === "icon" ? "h-9 w-9 rounded-full" : "h-10 rounded-2xl px-4 text-sm",
          className ?? "",
        ].join(" ")}
      >
        {variant === "icon" ? "–" : "Out of stock"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (!ready) return;
        if (!user) {
          router.push(`/login?next=${encodeURIComponent(pathname)}`);
          return;
        }
        add(product, 1);
      }}
      aria-label={`Add ${product.name} to cart`}
      className={[
        "inline-flex items-center justify-center bg-brand font-semibold text-white shadow-sm transition-[background-color,transform] duration-150 ease-out hover:bg-[#157a38] active:scale-[0.97] focus:outline-none focus:ring-4 focus:ring-[rgba(31,157,74,0.22)]",
        variant === "icon"
          ? "h-9 w-9 rounded-full"
          : "h-10 rounded-2xl px-4 text-sm",
        className ?? "",
      ].join(" ")}
    >
      {variant === "icon" ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M6 6h15l-1.5 9h-12z" strokeLinejoin="round" />
          <path d="M6 6 5 3H2" strokeLinecap="round" />
          <circle cx="9" cy="20" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="18" cy="20" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      ) : (
        "Add to cart"
      )}
    </button>
  );
}
