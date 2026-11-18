import { requireStaffSession } from "@/lib/admin/auth";
import { listSellableProducts } from "@/lib/admin/queries";
import { cardClass } from "@/lib/admin/format";
import { SaleForm } from "@/app/admin/_components/SaleForm";

export default async function StaffNewSalePage() {
  await requireStaffSession();
  const products = listSellableProducts();

  return (
    <main className="mx-auto w-full max-w-4xl">
      <div className={cardClass}>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Assist with a transaction</h1>
        <p className="mt-2 text-sm text-slate-600">
          Add the products the customer needs. Quantities come from unexpired batches. Payment stays pending so the cashier can collect it and print the receipt.
        </p>
        <div className="mt-6">
          <SaleForm products={products} assist />
        </div>
      </div>
    </main>
  );
}
