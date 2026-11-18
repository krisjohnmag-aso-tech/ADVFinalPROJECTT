import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import { panelHome } from "@/lib/admin/types";
import { ActionForm } from "@/app/admin/_components/FormError";
import { loginAdmin } from "@/app/admin/actions";
import { cardClass, fieldClass, primaryBtnClass } from "@/lib/admin/format";

export default async function CashierLoginPage() {
  const session = await getAdminSession();
  if (session) redirect(panelHome(session.role));

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-10 md:px-6">
      <div className={`${cardClass} w-full`}>
        <p className="text-sm font-semibold text-brand">301 EAST Drugstore</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Cashier sign in</h1>
        <p className="mt-2 text-sm text-slate-600">
          Cashiers open the register. Administrators who sign in here go to the admin console.
        </p>
        <ActionForm action={loginAdmin} className="mt-6 grid gap-4">
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Username or email
            <input name="username" autoComplete="username" className={fieldClass} required />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Password
            <input name="password" type="password" autoComplete="current-password" className={fieldClass} required />
          </label>
          <button type="submit" className={primaryBtnClass}>
            Sign in
          </button>
        </ActionForm>
        <div className="mt-5 rounded-2xl border border-border bg-surface p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">Demo account</p>
          <p className="mt-2">
            Username <span className="font-semibold">cashier</span>, password{" "}
            <span className="font-semibold">CashierDemo!2026</span>.
          </p>
          <p className="mt-3">
            Pharmacists and staff use the{" "}
            <Link href="/login" className="font-semibold text-brand">
              store login
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
