import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "../app/products/components/AddToCartButton";

function Stars() {
  return (
    <div className="flex gap-0.5 text-[#f5b301]" aria-label="Rated 5 out of 5">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current" aria-hidden>
          <path d="M10 1.6 12.4 6.7l5.6.7-4.1 3.8 1.1 5.5L10 14.1 5 16.7l1.1-5.5L2 7.4l5.6-.7L10 1.6z" />
        </svg>
      ))}
    </div>
  );
}

export default function ProductCard({ product, compact = false }) {
  const imageSrc =
    typeof product?.imageSrc === "string" && product.imageSrc.trim()
      ? product.imageSrc
      : typeof product?.image === "string" && product.image.trim()
        ? product.image
        : "/images/products/products.svg";

  if (compact) {
    return (
      <article className="group relative flex flex-col rounded-2xl border border-slate-100 bg-white p-3 shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)]">
        <Link href={`/product/${product.id}`} className="block">
          <div className="packshot relative aspect-square overflow-hidden rounded-xl">
            <Image
              src={imageSrc}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 50vw, 220px"
              className="object-contain p-3 transition duration-500 group-hover:scale-[1.04]"
            />
          </div>
          <div className="mt-3">
            <Stars />
          </div>
          <h3 className="mt-1.5 line-clamp-2 min-h-10 text-[13px] font-medium leading-5 text-slate-700 group-hover:text-[#157a38]">
            {product.name}
          </h3>
          <div className="mt-2 pr-10 text-sm font-bold text-slate-900">₱{product.price.toFixed(0)}</div>
        </Link>
        <div className="absolute bottom-3 right-3">
          <AddToCartButton product={product} variant="icon" />
        </div>
      </article>
    );
  }

  return (
    <div className="group rounded-3xl border border-border bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.06)] transition-transform duration-300 ease-out hover:-translate-y-1">
      <Link href={`/product/${product.id}`} className="block">
        <div className="packshot relative aspect-square overflow-hidden rounded-2xl">
          <Image
            src={imageSrc}
            alt={product.name}
            fill
            sizes="(max-width:1024px) 100vw, 420px"
            className="object-contain p-4 transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </div>
        <div className="mt-4 text-sm font-semibold text-slate-900 transition-colors duration-200 group-hover:text-brand">{product.name}</div>
        <div className="mt-1 line-clamp-2 text-sm text-slate-600">{product.description}</div>
      </Link>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="text-base font-semibold text-slate-900">₱{product.price.toFixed(0)}</div>
        <AddToCartButton product={product} />
      </div>
    </div>
  );
}
