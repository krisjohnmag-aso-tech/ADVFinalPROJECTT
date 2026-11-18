import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-slate-100 bg-[#f7faf8]">
      <div className="grid gap-8 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="text-lg font-extrabold text-[#1a8f42]">301 EAST</div>
          <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
            A neighborhood drugstore online — prescriptions, everyday relief, and family care in one place.
          </p>
        </div>
        <div>
          <div className="text-sm font-bold text-slate-900">Shop</div>
          <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
            <Link href="/products" className="hover:text-[#157a38]">All products</Link>
            <Link href="/category/otc" className="hover:text-[#157a38]">OTC</Link>
            <Link href="/category/wellness" className="hover:text-[#157a38]">Wellness</Link>
            <Link href="/category/baby-care" className="hover:text-[#157a38]">Baby care</Link>
          </div>
        </div>
        <div>
          <div className="text-sm font-bold text-slate-900">Help</div>
          <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
            <Link href="/contact" className="hover:text-[#157a38]">Contact</Link>
            <Link href="/prescription" className="hover:text-[#157a38]">Prescription</Link>
            <Link href="/cart" className="hover:text-[#157a38]">Cart</Link>
            <Link href="/account" className="hover:text-[#157a38]">Your account</Link>
          </div>
        </div>
        <div>
          <div className="text-sm font-bold text-slate-900">Visit</div>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Free shipping on orders over ₱1,999.
            <br />
            Secure checkout and pharmacist support.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-200 px-6 py-4 text-xs text-slate-500">
        © {new Date().getFullYear()} 301 EAST Drugstore
      </div>
    </footer>
  );
}
