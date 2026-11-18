import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCashierSession } from "@/lib/admin/auth";
import { getMysqlSale } from "@/lib/cashier/mysql";
import { updatePaymentStatus } from "@/app/admin/actions";
import { cardClass, fieldClass, formatDateTime, peso, primaryBtnClass, secondaryBtnClass } from "@/lib/admin/format";
import { ActionForm } from "@/app/admin/_components/FormError";
import { PrintButton } from "@/app/admin/_components/PrintButton";

export default async function CashierSaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCashierSession();
  const { id } = await params;
  const data = await getMysqlSale(Number(id));
  if (!data) notFound();
  const { sale, items } = data;
  const isPending = sale.payment_status === "pending";

  return (
    <main className="mx-auto grid w-full max-w-3xl gap-6">
      <div className={`${cardClass} print:border-slate-200 print:shadow-none`}>
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Receipt {sale.receipt_no}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {formatDateTime(sale.sale_date)}
              {sale.is_online ? " · Online customer order" : " · Counter sale"}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <PrintButton />
            <Link href="/cashier/sales?status=pending" className={secondaryBtnClass}>
              Back
            </Link>
          </div>
        </div>

        <div className="hidden print:block">
          <div className="text-lg font-semibold">301 EAST Drugstore</div>
          <div className="text-sm text-slate-600">Official receipt</div>
        </div>

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Receipt no.</dt>
            <dd className="mt-1 font-semibold text-slate-900">{sale.receipt_no}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Processed by</dt>
            <dd className="mt-1 font-semibold text-slate-900">{sale.cashier_name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Customer</dt>
            <dd className="mt-1 font-semibold text-slate-900">
              {sale.customer_name || (sale.customer_id ? `Customer #${sale.customer_id}` : "Walk-in")}
            </dd>
            {sale.customer_email ? <dd className="mt-1 text-xs text-slate-500">{sale.customer_email}</dd> : null}
            {sale.customer_phone ? <dd className="mt-1 text-xs text-slate-500">{sale.customer_phone}</dd> : null}
          </div>
          <div>
            <dt className="text-slate-500">Payment</dt>
            <dd className="mt-1 font-semibold capitalize text-slate-900">
              {sale.payment_method} · {sale.payment_status}
            </dd>
          </div>
        </dl>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Item</th>
                <th className="pb-2 font-medium">Qty</th>
                <th className="pb-2 font-medium">Unit price</th>
                <th className="pb-2 font-medium">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.sale_item_id} className="border-t border-border">
                  <td className="py-3">{item.product_name}</td>
                  <td className="py-3">{item.quantity}</td>
                  <td className="py-3">{peso(item.unit_price)}</td>
                  <td className="py-3">{peso(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 text-right text-lg font-semibold text-slate-900">Total {peso(sale.total_amount)}</div>
      </div>

      <section className={`${cardClass} print:hidden`}>
        <h2 className="text-lg font-semibold text-slate-900">Manage payment</h2>
        <p className="mt-1 text-sm text-slate-600">
          {isPending
            ? "Collect payment from the customer, mark this sale paid, then print the receipt."
            : "Update payment status if needed, then print the receipt."}
        </p>
        <ActionForm action={updatePaymentStatus} className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="sale_id" value={sale.sale_id} />
          <label className="grid min-w-48 flex-1 gap-2 text-sm font-semibold text-slate-800">
            Status
            <select name="payment_status" defaultValue={sale.payment_status} className={fieldClass}>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>
          <button type="submit" className={primaryBtnClass}>
            {isPending ? "Confirm payment" : "Save status"}
          </button>
        </ActionForm>
      </section>
    </main>
  );
}
