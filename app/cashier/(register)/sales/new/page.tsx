import { requireCashierSession } from "@/lib/admin/auth";
import { listMysqlSellableProducts } from "@/lib/cashier/mysql";
import { cardClass } from "@/lib/admin/format";
import { SaleForm } from "@/app/admin/_components/SaleForm";

export default async function CashierNewSalePage() {
  await requireCashierSession();
  const products = await listMysqlSellableProducts();

  return (
    <main className="mx-auto w-full max-w-4xl">
      <div className={cardClass}>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Record sale</h1>
        <p className="mt-2 text-sm text-slate-600">
          Process a walk-in purchase: add items, take payment, and generate a receipt. Stock comes from unexpired
          batches (FEFO).
        </p>
        <div className="mt-6">
          <SaleForm products={products} />
        </div>
      </div>
    </main>
  );
}
