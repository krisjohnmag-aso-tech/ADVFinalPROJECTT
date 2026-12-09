"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../auth/AuthProvider";
import { loadMyPrescriptionRequests, replyToPharmacist } from "@/app/actions/prescriptions";
import type { PrescriptionRequest } from "@/lib/storefront/prescriptions";

export function RepliesPanel() {
  const { user, ready } = useAuth();
  const [requests, setRequests] = useState<PrescriptionRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);

  async function refresh(current = user) {
    if (!current) return;
    const result = await loadMyPrescriptionRequests({
      email: current.email,
      firebaseUid: current.id,
    });
    if (result.ok) {
      setRequests(result.requests ?? []);
      setError(null);
    } else {
      setError(result.error);
    }
  }

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void loadMyPrescriptionRequests({
      email: user.email,
      firebaseUid: user.id,
    }).then((result) => {
      if (cancelled) return;
      if (result.ok) setRequests(result.requests ?? []);
      else setError(result.error);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6 md:py-10">
        <p className="text-sm text-slate-600">Checking your account…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-6 md:px-6 md:py-10">
        <div className="rounded-3xl border border-border bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
          <h1 className="text-2xl font-semibold text-slate-900">Pharmacist replies</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in to read replies and write back.</p>
          <Link
            href="/login?next=%2Freplies"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-2xl bg-brand px-5 text-sm font-semibold text-white"
          >
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Pharmacist replies</h1>
          <p className="mt-1 text-sm text-slate-600">
            This panel is only for the conversation. You and the pharmacist can reply as many times as you need.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="text-sm font-semibold text-brand hover:underline"
        >
          Check for a reply
        </button>
      </div>

      {error ? <p className="mt-4 text-sm text-slate-700">{error}</p> : null}

      {requests.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-border bg-white p-6 text-sm text-slate-600 shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
          No conversations yet. Use Add Receipt Image on a product page to start one.
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {requests.map((request) => (
            <article
              key={request.requestId}
              className="rounded-3xl border border-border bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {request.medicineName ? request.medicineName : "Receipt conversation"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {request.status === "answered" ? "Pharmacist replied" : "Waiting for the pharmacist"}
                  </p>
                </div>
                {request.imageUrl ? (
                  <a href={request.imageUrl} target="_blank" rel="noreferrer">
                    <img
                      src={request.imageUrl}
                      alt="Receipt you sent"
                      className="h-16 w-16 rounded-xl border border-border object-cover"
                    />
                  </a>
                ) : null}
              </div>

              <div className="mt-4 grid max-h-[32rem] gap-2 overflow-y-auto pr-1">
                {request.messages.map((message) => (
                  <div
                    key={message.messageId}
                    className={
                      message.senderRole === "pharmacist"
                        ? "rounded-2xl bg-brand-soft px-4 py-3 text-sm"
                        : "rounded-2xl bg-surface px-4 py-3 text-sm"
                    }
                  >
                    <p className="text-xs font-semibold text-slate-500">
                      {message.senderRole === "pharmacist" ? message.senderName || "Pharmacist" : "You"}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-slate-800">{message.body}</p>
                    {message.imageUrl ? (
                      <a href={message.imageUrl} target="_blank" rel="noreferrer" className="mt-2 block">
                        <img
                          src={message.imageUrl}
                          alt="Photo in this message"
                          className="max-h-48 rounded-xl border border-border object-contain"
                        />
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>

              <form
                className="mt-4 grid gap-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  const formData = new FormData(form);
                  formData.set("requestId", String(request.requestId));
                  formData.set("name", user.name);
                  formData.set("email", user.email);
                  formData.set("firebaseUid", user.id);
                  setPendingId(request.requestId);
                  setError(null);
                  const result = await replyToPharmacist(formData);
                  setPendingId(null);
                  if (!result.ok) {
                    setError(result.error);
                    return;
                  }
                  form.reset();
                  setRequests(result.requests ?? []);
                }}
              >
                <textarea
                  name="body"
                  rows={2}
                  placeholder="Write another concern or question"
                  className="rounded-2xl border border-border bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none focus:border-brand/40"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="text-xs text-slate-600 file:mr-2 file:rounded-xl file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                  />
                  <button
                    type="submit"
                    disabled={pendingId === request.requestId}
                    className="inline-flex h-10 items-center justify-center rounded-2xl bg-brand px-4 text-sm font-semibold text-white hover:bg-[#157a38] disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {pendingId === request.requestId ? "Sending…" : "Reply"}
                  </button>
                </div>
              </form>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
