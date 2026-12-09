"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { products } from "../data/products";
import { useAuth } from "../app/auth/AuthProvider";
import { useCart } from "../app/cart/CartProvider";
import { useSearch } from "../app/search/SearchProvider";

const links = [
  { href: "/category/otc", label: "OTC" },
  { href: "/category/wellness", label: "Wellness" },
  { href: "/category/prescription", label: "Prescription" },
  { href: "/category/first-aid", label: "First Aid" },
  { href: "/category/personal-care", label: "Personal Care" },
  { href: "/category/baby-care", label: "Baby Care" },
  { href: "/replies", label: "Replies" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { query, setQuery } = useSearch();
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [query]);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 md:gap-5 md:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#1f9d4a] to-[#12b3a0] text-white shadow-sm">
            <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden>
              <path
                d="M16 4c2 4 2 6 0 8 4-1 7 1 8 4-4 0-6 2-6 6 0-4-2-6-6-6 1-3 4-5 8-4-2-2-2-4 0-8z"
                fill="currentColor"
              />
              <path d="M16 13v10M11 18h10" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block text-[17px] font-extrabold tracking-tight text-[#1a8f42]">
              301 EAST
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Drugstore
            </span>
          </span>
        </Link>

        <form
          className="relative min-w-0 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
            router.push("/products");
          }}
        >
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Search medicine, medical products"
            className="h-11 w-full rounded-full border border-slate-200 bg-[#f7f9fb] pl-4 pr-12 text-sm text-slate-800 outline-none transition focus:border-[#1f9d4a]/40 focus:bg-white focus:shadow-[0_0_0_4px_rgba(31,157,74,0.12)]"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-white hover:text-[#1f9d4a]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>
          {open && query.trim() ? (
            <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              {matches.length === 0 ? (
                <div className="px-4 py-3 text-sm text-slate-500">No matching products.</div>
              ) : (
                matches.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.id}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[#f3faf5]"
                  >
                    <span className="truncate font-medium text-slate-800">{p.name}</span>
                    <span className="shrink-0 text-slate-500">₱{p.price}</span>
                  </Link>
                ))
              )}
            </div>
          ) : null}
        </form>

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <>
              <Link href="/replies" className="hidden text-sm font-semibold text-slate-700 hover:text-[#1f9d4a] sm:inline">
                Replies
              </Link>
              <Link href="/account" className="hidden items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#1f9d4a] sm:inline-flex">
                <UserIcon />
                {user.name}
              </Link>
              <button onClick={logout} className="hidden text-sm text-slate-500 hover:text-slate-800 md:inline">
                Logout
              </button>
            </>
          ) : (
            <Link href="/login" className="hidden items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#1f9d4a] sm:inline-flex">
              <UserIcon />
              Your Account
            </Link>
          )}
          <Link href="/cart" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#1f9d4a]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 6h15l-1.5 9h-12z" strokeLinejoin="round" />
              <path d="M6 6 5 3H2" strokeLinecap="round" />
              <circle cx="9" cy="20" r="1.2" fill="currentColor" stroke="none" />
              <circle cx="18" cy="20" r="1.2" fill="currentColor" stroke="none" />
            </svg>
            <span className="hidden sm:inline">Your Cart</span>
            <span key={count} className="pop grid h-5 min-w-5 place-items-center rounded-full bg-[#1f9d4a] px-1 text-[11px] font-bold text-white">
              {count}
            </span>
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-slate-100 px-4 py-2 md:px-6">
        <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.label}
                href={l.href}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium ${
                  active ? "bg-[#e8f7ee] text-[#157a38]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19" strokeLinecap="round" />
    </svg>
  );
}
