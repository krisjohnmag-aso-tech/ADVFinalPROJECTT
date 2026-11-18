import Image from "next/image";
import Link from "next/link";
import HeroCarousel from "../components/HeroCarousel";
import ProductCard from "../components/ProductCard";
import { listStorefrontProducts } from "@/lib/storefront/catalog";

const trendingIds = [
  "well-omega-3",
  "pc-sunscreen-spf50",
  "otc-paracetamol-500",
  "well-vitamin-c-1000",
  "pc-face-moisturizer-50",
  "baby-lotion-200",
  "otc-cetirizine-10",
  "fa-wound-care-kit",
];

const offerIds = ["well-omega-3", "pc-sunscreen-spf50"];
const topIds = [
  "otc-cetirizine-10",
  "well-vitamin-d3",
  "pc-face-moisturizer-50",
  "baby-shampoo-200",
];

const promos = [
  {
    href: "/category/personal-care",
    image: "/images/categories/Personal.png",
    alt: "Personal care collection",
  },
  {
    href: "/category/wellness",
    image: "/images/categories/Wellness.png",
    alt: "Wellness and supplements",
  },
  {
    href: "/category/baby-care",
    image: "/images/categories/BabyCare.png",
    alt: "Baby care products",
  },
];

const reviews = [
  {
    name: "Mara Santos",
    text: "Fast delivery and the pharmacist notes made the refill easy to understand.",
  },
  {
    name: "Jon Reyes",
    text: "I keep vitamins and first aid in one order. The photos match what arrives.",
  },
];

function byIds(products: ReturnType<typeof listStorefrontProducts>, ids: string[]) {
  return ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is (typeof products)[number] => Boolean(p));
}

export default function Home() {
  const products = listStorefrontProducts();
  const trending = byIds(products, trendingIds);
  const offers = byIds(products, offerIds);
  const top = byIds(products, topIds);

  return (
    <div className="bg-white">
      <HeroCarousel />

      <section className="grid grid-cols-2 gap-4 border-b border-slate-100 px-4 py-6 sm:px-6 md:grid-cols-4">
        <Trust
          title="Free Shipping & Returns"
          text="For all orders over ₱1,999"
          icon="truck"
        />
        <Trust title="Secure Payment" text="We ensure secure payment" icon="card" />
        <Trust title="Money Back Guarantee" text="Returning money within 30 days" icon="refresh" />
        <Trust title="24/7 Customer Support" text="Friendly customer support" icon="chat" />
      </section>

      <section className="grid gap-4 px-4 py-6 sm:px-6 md:grid-cols-3">
        {promos.map((promo) => (
          <Link
            key={promo.href}
            href={promo.href}
            className="group relative aspect-[16/10] overflow-hidden rounded-2xl shadow-[0_12px_30px_rgba(15,23,42,0.08)]"
          >
            <Image
              src={promo.image}
              alt={promo.alt}
              fill
              sizes="(max-width: 768px) 100vw, 380px"
              className="object-cover transition duration-500 group-hover:scale-[1.04]"
            />
          </Link>
        ))}
      </section>

      <section className="grid gap-8 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:pb-10">
        <div>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Trending Products</h2>
            <Link href="/products" className="text-sm font-semibold text-[#1f9d4a] hover:underline">
              View All ›
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {trending.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>

        <aside className="space-y-8">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Special Offers For You</h2>
              <Link href="/category/wellness" className="text-xs font-semibold text-[#1f9d4a]">
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {offers.map((p, index) => (
                <Link
                  key={p.id}
                  href={`/product/${p.id}`}
                  className="flex gap-3 rounded-2xl border border-slate-100 bg-gradient-to-r from-[#f3fbf6] to-white p-3 shadow-sm transition hover:-translate-y-0.5"
                >
                  <div className="packshot relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                    <Image src={p.imageSrc} alt="" fill sizes="96px" className="object-contain p-1.5" />
                    <span className="absolute left-1 top-1 rounded-md bg-[#1f9d4a] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {index === 0 ? "15% OFF" : "20% OFF"}
                    </span>
                  </div>
                  <div className="min-w-0 py-1">
                    <div className="line-clamp-2 text-sm font-semibold text-slate-800">{p.name}</div>
                    <div className="mt-1 text-xs text-slate-500">{p.category}</div>
                    <div className="mt-2 text-sm font-bold text-slate-900">₱{p.price.toFixed(0)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Top Selling Product</h2>
              <Link href="/products" className="text-xs font-semibold text-[#1f9d4a]">
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {top.map((p) => (
                <Link key={p.id} href={`/product/${p.id}`} className="flex items-center gap-3">
                  <div className="packshot relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                    <Image src={p.imageSrc} alt="" fill sizes="56px" className="object-contain p-1" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-800">{p.name}</div>
                    <div className="text-xs font-semibold text-slate-500">₱{p.price.toFixed(0)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid gap-3">
            <Link href="/category/first-aid" className="relative h-28 overflow-hidden rounded-2xl">
              <Image src="/images/categories/FirstAid.png" alt="First aid supplies" fill sizes="300px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0e7a3b]/80 to-[#1aa34c]/35" />
              <div className="absolute inset-0 flex flex-col justify-center px-4 text-white">
                <div className="text-sm font-bold">Medical info, ready</div>
                <div className="text-xs text-white/85">Bandages, antiseptics, and kits</div>
              </div>
            </Link>
            <Link href="/products" className="relative h-28 overflow-hidden rounded-2xl">
              <Image src="/images/categories/OTC.png" alt="Over the counter medicines" fill sizes="300px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#149e78]/80 to-[#1f9d4a]/30" />
              <div className="absolute inset-0 flex flex-col justify-center px-4 text-white">
                <div className="text-lg font-extrabold">Get 25% off</div>
                <div className="text-sm font-semibold">Free delivery over ₱1,999</div>
              </div>
            </Link>
          </div>

          <div>
            <h2 className="mb-3 text-base font-bold text-slate-900">What Our Client Say</h2>
            <div className="space-y-3">
              {reviews.map((review) => (
                <figure key={review.name} className="rounded-2xl border border-slate-100 bg-[#f8fafb] p-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1f9d4a] text-xs font-bold text-white">
                      {review.name.slice(0, 1)}
                    </span>
                    <figcaption className="text-sm font-semibold text-slate-800">{review.name}</figcaption>
                  </div>
                  <blockquote className="mt-2 text-xs leading-5 text-slate-600">{review.text}</blockquote>
                </figure>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function Trust({
  title,
  text,
  icon,
}: {
  title: string;
  text: string;
  icon: "truck" | "card" | "refresh" | "chat";
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#e8f7ee] text-[#1f9d4a]">
        <TrustIcon name={icon} />
      </span>
      <div>
        <div className="text-sm font-bold text-slate-900">{title}</div>
        <div className="mt-0.5 text-xs leading-5 text-slate-500">{text}</div>
      </div>
    </div>
  );
}

function TrustIcon({ name }: { name: "truck" | "card" | "refresh" | "chat" }) {
  const common = "h-5 w-5";
  if (name === "truck") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7" strokeLinejoin="round" />
        <circle cx="7" cy="17.5" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="17" cy="17.5" r="1.3" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (name === "card") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18" />
      </svg>
    );
  }
  if (name === "refresh") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M20 12a8 8 0 1 1-2.3-5.6" strokeLinecap="round" />
        <path d="M20 5v5h-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 16.5 4 20l4.2-1.2A8 8 0 1 0 6 16.5z" strokeLinejoin="round" />
    </svg>
  );
}
