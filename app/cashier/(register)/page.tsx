import Link from "next/link";
import { requireCashierSession } from "@/lib/admin/auth";
import { getMysqlCashierDeskData } from "@/lib/cashier/mysql";
import { cardClass, formatDateTime, peso, primaryBtnClass, secondaryBtnClass } from "@/lib/admin/format";
import { AlertBanner, EmptyState } from "@/app/admin/_components/AdminUi";

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className={cardClass}>
      <div className="text-sm text-slate-600">{label}</div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
}

export default async function CashierDeskPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const session = await requireCashierSession();
  const params = await searchParams;
  const data = await getMysqlCashierDeskData(session.username);

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Cashier register</h1>
          <p className="mt-1 text-sm text-slate-600">
            Process customer purchases, record sales transactions, manage payments, and generate receipts.
          </p>
        </div>
        <Link href="/cashier/sales/new" className={primaryBtnClass}>
          Record a sale
        </Link>
      </div>

      {params.denied ? (
        <div className="mt-4">
          <AlertBanner>That tool is limited to administrators. You can keep using the register.</AlertBanner>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today’s sales" value={String(data.todayCount)} hint={peso(data.todayTotal)} />
        <StatCard label="Your sales today" value={String(data.myTodayCount)} hint={peso(data.myTodayTotal)} />
        <StatCard label="Pending payments" value={String(data.pendingCount)} hint={peso(data.pendingTotal)} />
        <StatCard label="Role" value="Cashier" hint={session.username} />
      </div>

      <section className={`${cardClass} mt-6`}>
        <h2 className="text-lg font-semibold text-slate-900">Cashier tools</h2>
        <p className="mt-1 text-sm text-slate-600">
          Customers place online orders. This register is for purchases, sales transactions, payments, and receipts.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/cashier/sales/new" className={primaryBtnClass}>
            Record sale
          </Link>
          <Link href="/cashier/sales?status=pending" className={secondaryBtnClass}>
            Manage payments
          </Link>
          <Link href="/cashier/sales" className={secondaryBtnClass}>
            Generate receipts
          </Link>
        </div>
      </section>

      <section className={`${cardClass} mt-6`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Pending customer payments</h2>
            <p className="mt-1 text-sm text-slate-600">
              Online orders and unpaid counter sales waiting for cashier confirmation.
            </p>
          </div>
          <Link href="/cashier/sales?status=pending" className="text-sm font-semibold text-brand">
            View all
          </Link>
        </div>
        {data.pendingSales.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No pending payments" body="New online orders will show here until payment is marked paid." />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="pb-2 font-medium">Receipt</th>
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium">Source</th>
                  <th className="pb-2 font-medium">Method</th>
                  <th className="pb-2 font-medium">Total</th>
                  <th className="pb-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {data.pendingSales.map((sale) => (
                  <tr key={sale.sale_id} className="border-t border-border">
                    <td className="py-3">
                      <Link href={`/cashier/sales/${sale.sale_id}`} className="font-semibold text-brand">
                        {sale.receipt_no}
                      </Link>
                      <div className="text-xs text-slate-500">{formatDateTime(sale.sale_date)}</div>
                    </td>
                    <td className="py-3">
                      {sale.customer_name || (sale.customer_id ? `Customer #${sale.customer_id}` : "Walk-in")}
                      {sale.customer_email ? (
                        <div className="text-xs text-slate-500">{sale.customer_email}</div>
                      ) : null}
                    </td>
                    <td className="py-3">{sale.is_online ? "Online order" : "Counter"}</td>
                    <td className="py-3 capitalize">{sale.payment_method}</td>
                    <td className="py-3">{peso(sale.total_amount)}</td>
                    <td className="py-3">
                      <Link href={`/cashier/sales/${sale.sale_id}`} className="font-semibold text-brand">
                        Collect / receipt
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`${cardClass} mt-6`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Recent transactions</h2>
          <Link href="/cashier/sales" className="text-sm font-semibold text-brand">
            View all
          </Link>
        </div>
        {data.recentSales.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No transactions yet" body="Record a sale or wait for a customer online order." />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="pb-2 font-medium">Receipt</th>
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Cashier</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSales.map((sale) => (
                  <tr key={sale.sale_id} className="border-t border-border">
                    <td className="py-3">
                      <Link href={`/cashier/sales/${sale.sale_id}`} className="font-semibold text-brand">
                        {sale.receipt_no}
                      </Link>
                    </td>
                    <td className="py-3 text-slate-600">{formatDateTime(sale.sale_date)}</td>
                    <td className="py-3">{sale.cashier_name}</td>
                    <td className="py-3 capitalize">{sale.payment_status}</td>
                    <td className="py-3">{peso(sale.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
