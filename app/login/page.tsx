"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { loginDeskAccount } from "../admin/actions";
import { useAuth } from "../auth/AuthProvider";
import { safeAuthNext } from "../auth/RequireCustomerAuth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeAuthNext(searchParams.get("next"));
  const { login, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-6 md:px-6 md:py-10">
        <div className="rounded-3xl border border-border bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            You’re already logged in
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Use the navbar to browse products or checkout.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/account"
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-brand px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#157a38]"
            >
              Go to account
            </Link>
            <Link
              href="/products"
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-border bg-white px-5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
            >
              Browse products
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6 md:px-6 md:py-10">
      <div className="rounded-3xl border border-border bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Login
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Customers sign in to browse products, search for items, and place online orders. Pharmacist/Staff and cashier accounts open their own desks.
        </p>

        <form
          className="mt-6 grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setPending(true);
            setError(null);
            const desk = await loginDeskAccount({ identifier: email, password });
            if (desk.status === "ok") {
              router.push(desk.redirectTo);
              router.refresh();
              return;
            }
            if (desk.status === "invalid") {
              setPending(false);
              setError(desk.error);
              return;
            }
            if (!email.includes("@")) {
              setPending(false);
              setError("Incorrect email or password.");
              return;
            }
            const res = await login({ email, password });
            setPending(false);
            if (!res.ok) {
              setError(res.error ?? "Login failed.");
              return;
            }
            router.push(next);
          }}
        >
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Email or username
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="text"
              autoComplete="username"
              placeholder="you@example.com"
              className="h-11 rounded-2xl border border-border bg-white px-4 text-sm text-slate-900 shadow-sm outline-none focus:border-brand/40 focus:shadow-[0_0_0_4px_rgba(31,157,74,0.12)]"
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Password
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="••••••••"
              className="h-11 rounded-2xl border border-border bg-white px-4 text-sm text-slate-900 shadow-sm outline-none focus:border-brand/40 focus:shadow-[0_0_0_4px_rgba(31,157,74,0.12)]"
              required
            />
          </label>

          {error ? (
            <div className="rounded-2xl border border-border bg-surface p-3 text-sm text-slate-700">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-brand px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#157a38] disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Login"}
          </button>
        </form>

        <div className="mt-5 text-sm text-slate-600">
          No account?{" "}
          <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-brand">
            Create one
          </Link>
        </div>

        <div className="mt-5 rounded-2xl border border-border bg-surface p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">Demo accounts</p>
          <ul className="mt-2 grid gap-1">
            <li>
              <span className="text-slate-500">Pharmacist</span> pharmacist / PharmaDesk!2026
            </li>
            <li>
              <span className="text-slate-500">Staff</span> staff / StaffDemo!2026
            </li>
            <li>
              <span className="text-slate-500">Cashier</span> cashier / CashierDemo!2026
            </li>
            <li>
              <span className="text-slate-500">Admin</span> admin / PharmaAdmin!2026
            </li>
          </ul>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

