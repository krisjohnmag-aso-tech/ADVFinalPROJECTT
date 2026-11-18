"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const slides = [
  {
    title: "Improving Health With the Best Medicine",
    subtitle: "Trusted medicines, daily care, and pharmacist support — stocked and ready when you need them.",
    backdrop: "/images/hero/3.png",
    backdropAlt: "Pharmacy shelves stocked with medicine",
    inset: "/images/hero/2.png",
    insetAlt: "Mortar, leaves, and medicine bottles",
    floats: [
      { src: "/images/products/Oil.png", alt: "Omega-3 fish oil" },
      { src: "/images/products/Sunscreen.png", alt: "Daily facial moisturizer" },
      { src: "/images/products/Vitamins.png", alt: "Vitamin C" },
    ],
  },
  {
    title: "Everyday Wellness, Ready at Home",
    subtitle: "Vitamins, skin care, and immune support from the same shelves you already shop.",
    backdrop: "/images/hero/2.png",
    backdropAlt: "Herbal medicine still life",
    inset: "/images/categories/Wellness.png",
    insetAlt: "Wellness supplements",
    floats: [
      { src: "/images/products/D3.png", alt: "Vitamin D3" },
      { src: "/images/products/Cetirizine.png", alt: "Cetirizine" },
      { src: "/images/products/HandSanitizer.png", alt: "Hand sanitizer" },
    ],
  },
  {
    title: "Care for Every Part of the Family",
    subtitle: "Skin, baby, and first-aid essentials, brought together in one neighborhood drugstore.",
    backdrop: "/images/categories/Personal.png",
    backdropAlt: "Personal care products",
    inset: "/images/categories/BabyCare.png",
    insetAlt: "Baby care products",
    floats: [
      { src: "/images/products/Face2.png", alt: "Face moisturizer" },
      { src: "/images/products/Toothpaste.png", alt: "Toothpaste" },
      { src: "/images/products/Lotion.png", alt: "Baby lotion" },
    ],
  },
];

export default function HeroCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, []);

  const slide = slides[active];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#0e7a3b] via-[#1aa34c] to-[#0f9a78] text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 20%, rgba(255,255,255,0.35), transparent 28%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.18), transparent 26%)",
        }}
      />
      <div className="relative grid min-h-[440px] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
            301 East Drugstore
          </p>
          <h1 className="mt-3 max-w-xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            {slide.title}
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-white/85 sm:text-base">
            {slide.subtitle}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/products"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#157a38] shadow-sm hover:bg-[#f3fff6]"
            >
              Shop Now
              <span aria-hidden>↗</span>
            </Link>
            <Link
              href="/products"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/40 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              Top Products
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        <div className="relative min-h-[280px] lg:min-h-full">
          {slides.map((s, idx) => (
            <div
              key={s.backdrop}
              className={`absolute inset-0 transition-opacity duration-700 ${idx === active ? "opacity-100" : "opacity-0"}`}
            >
              <Image
                src={s.backdrop}
                alt={s.backdropAlt}
                fill
                priority={idx === 0}
                sizes="(max-width: 1024px) 100vw, 620px"
                className="object-cover object-center"
              />
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-[#128a42] via-[#128a42]/55 to-[#128a42]/10" />
          <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#149445] to-transparent lg:w-40" />

          <div className="absolute bottom-6 left-4 right-4 z-10 flex items-end justify-between gap-3 sm:left-8 sm:right-8">
            <div className="relative h-28 w-40 overflow-hidden rounded-2xl shadow-[0_16px_40px_rgba(0,0,0,0.28)] ring-2 ring-white/70 sm:h-32 sm:w-48">
              <Image src={slide.inset} alt={slide.insetAlt} fill sizes="200px" className="object-cover" />
            </div>
            <div className="relative h-16 w-28 overflow-hidden rounded-xl shadow-lg ring-2 ring-white/80 sm:h-20 sm:w-36">
              <Image
                src="/images/hero/0.png"
                alt="301 East Drugstore logo"
                fill
                sizes="160px"
                className="object-cover object-center"
              />
            </div>
          </div>

          <div className="absolute right-4 top-6 z-10 flex flex-col gap-3 sm:right-8 sm:top-8">
            {slide.floats.map((item, i) => (
              <div
                key={item.src}
                className="packshot relative h-[72px] w-[72px] overflow-hidden rounded-2xl shadow-[0_12px_30px_rgba(0,0,0,0.22)] ring-2 ring-white sm:h-20 sm:w-20"
                style={{ transform: `translateX(${i === 1 ? "-18px" : "0"})` }}
              >
                <Image src={item.src} alt={item.alt} fill sizes="80px" className="object-contain p-1.5" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 left-6 z-20 flex items-center gap-2 sm:left-12">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Show highlight ${i + 1}`}
            onClick={() => setActive(i)}
            className={`h-2.5 rounded-full transition-all ${i === active ? "w-7 bg-white" : "w-2.5 bg-white/45 hover:bg-white/70"}`}
          />
        ))}
      </div>
    </section>
  );
}
