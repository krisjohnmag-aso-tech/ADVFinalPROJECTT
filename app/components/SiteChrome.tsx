"use client";

import { usePathname } from "next/navigation";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideChrome =
    pathname.startsWith("/admin") || pathname.startsWith("/staff") || pathname.startsWith("/cashier");

  if (hideChrome) return children;

  return (
    <div className="min-h-full bg-[#e4ebf2] px-2 py-3 sm:px-4 sm:py-5">
      <div className="mx-auto min-h-full max-w-[1240px] overflow-hidden bg-white shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
        <Navbar />
        {children}
        <Footer />
      </div>
    </div>
  );
}
