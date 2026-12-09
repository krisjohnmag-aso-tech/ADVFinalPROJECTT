import Link from "next/link";
import { requireStaffSession } from "@/lib/admin/auth";
import { cardClass, formatDateTime, primaryBtnClass, secondaryBtnClass } from "@/lib/admin/format";
import { EmptyState } from "@/app/admin/_components/AdminUi";
import { ActionForm } from "@/app/admin/_components/FormError";
import { replyToPrescriptionRequest } from "@/app/actions/prescriptions";
import { listPrescriptionRequests } from "@/lib/storefront/prescriptions";

export default async function StaffPrescriptionsPage() {
  await requireStaffSession();
  const requests = await listPrescriptionRequests();
  const pending = requests.filter((request) => request.status === "pending").length;

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Prescription help</h1>
          <p className="mt-1 text-sm text-slate-600">
            Customers can keep writing after you reply. Answer each message in the conversation.
          </p>
        </div>
        <Link href="/staff" className={secondaryBtnClass}>
          Back to desk
        </Link>
      </div>

      {pending > 0 ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {pending} customer {pending === 1 ? "request is" : "requests are"} waiting for you.
        </div>
      ) : null}

      {requests.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No prescription requests yet"
            body="When a customer adds a photo or asks which prescription it is, it will show up here."
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {requests.map((request) => (
            <article key={request.requestId} className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900">{request.customerName}</div>
                  <div className="text-sm text-slate-600">{request.customerEmail}</div>
                </div>
                <div className="text-xs text-slate-500">{formatDateTime(request.createdAt)}</div>
              </div>
              {request.medicineName ? (
                <p className="mt-3 text-sm font-semibold text-slate-900">Identified as {request.medicineName}</p>
              ) : null}
              {request.imageUrl ? (
                <a href={request.imageUrl} target="_blank" rel="noreferrer" className="mt-3 block">
                  <img
                    src={request.imageUrl}
                    alt={`Prescription from ${request.customerName}`}
                    className="max-h-80 w-full rounded-2xl border border-border object-contain bg-surface"
                  />
                </a>
              ) : null}

              <div className="mt-4 grid gap-2">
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
                      {message.senderRole === "pharmacist" ? message.senderName || "Pharmacist" : request.customerName}
                      {" · "}
                      {formatDateTime(message.createdAt)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-slate-800">{message.body}</p>
                    {message.imageUrl ? (
                      <a href={message.imageUrl} target="_blank" rel="noreferrer" className="mt-2 block">
                        <img
                          src={message.imageUrl}
                          alt="Photo in this message"
                          className="max-h-64 rounded-xl border border-border object-contain bg-white"
                        />
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>

              <ActionForm action={replyToPrescriptionRequest} className="mt-4 grid gap-3">
                <input type="hidden" name="requestId" value={request.requestId} />
                <label className="grid gap-2 text-sm font-semibold text-slate-800">
                  Medicine name, if you are identifying it
                  <input
                    name="medicineName"
                    placeholder="Example: Amoxicillin 500 mg capsule"
                    className="h-11 rounded-2xl border border-border bg-white px-4 text-sm font-normal text-slate-900 shadow-sm outline-none focus:border-brand/40"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-slate-800">
                  Reply
                  <textarea
                    name="answer"
                    required
                    rows={3}
                    placeholder="Reply as many times as the customer needs. The conversation stays open."
                    className="rounded-2xl border border-border bg-white px-4 py-3 text-sm font-normal text-slate-900 shadow-sm outline-none focus:border-brand/40"
                  />
                </label>
                <div>
                  <button type="submit" className={primaryBtnClass}>
                    Send reply
                  </button>
                </div>
              </ActionForm>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
