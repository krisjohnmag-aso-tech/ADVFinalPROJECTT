"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function CashierNav({
  links,
}: {
  links: Array<{ href: string; label: string }>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <nav className="mt-5 grid gap-1">
      {links.map((link) => {
        const [path, query = ""] = link.href.split("?");
        const expected = new URLSearchParams(query);
        const queryMatches =
          expected.size === 0 ||
          [...expected.entries()].every(([key, value]) => searchParams.get(key) === value);
        const exactRegister = path === "/cashier" && pathname === "/cashier" && expected.size === 0;
        const nested =
          path !== "/cashier" &&
          (pathname === path || pathname.startsWith(`${path}/`)) &&
          queryMatches &&
          // Prefer the more specific pending filter over the plain sales list.
          !(path === "/cashier/sales" && expected.size === 0 && searchParams.get("status") === "pending");
        const active = exactRegister || nested;

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-2xl px-3 py-2 text-sm ${
              active ? "bg-brand-soft font-semibold text-slate-900" : "text-slate-700 hover:bg-brand-soft"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
