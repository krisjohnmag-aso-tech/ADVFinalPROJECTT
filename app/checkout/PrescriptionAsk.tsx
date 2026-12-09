"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "../auth/AuthProvider";
import { submitPrescriptionRequest } from "@/app/actions/prescriptions";

export function PrescriptionAsk() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function clearImage() {
    setImage(null);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  }

  return (
    <section className="mt-6 rounded-3xl border border-border bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Not sure which prescription this is?</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Add a photo of the prescription, or ask which one it is. The pharmacist is notified and will assist you.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen((value) => !value);
            setError(null);
          }}
          className="inline-flex h-11 items-center justify-center rounded-2xl bg-brand px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#157a38]"
        >
          {open ? "Close" : "Ask the pharmacist"}
        </button>
      </div>

      {open ? (
        <form
          ref={formRef}
          className="mt-5 grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!user) {
              setError("Sign in before sending a prescription to the pharmacist.");
              return;
            }
            if (!image && question.trim().length < 8) {
              setError("Add a photo of the prescription, or ask which prescription it is.");
              return;
            }
            setPending(true);
            setError(null);
            setNotice(null);
            const formData = new FormData();
            formData.set("name", user.name);
            formData.set("email", user.email);
            formData.set("firebaseUid", user.id);
            formData.set("question", question);
            if (image) formData.set("image", image);
            const result = await submitPrescriptionRequest(formData);
            setPending(false);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            setQuestion("");
            clearImage();
            formRef.current?.reset();
            setOpen(false);
            setNotice("Sent. Open Replies to read the pharmacist and write back as many times as you need.");
          }}
        >
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Photo of the prescription
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setImage(file);
                setPreviewUrl((current) => {
                  if (current) URL.revokeObjectURL(current);
                  return file ? URL.createObjectURL(file) : null;
                });
              }}
              className="rounded-2xl border border-border bg-white px-4 py-3 text-sm font-normal text-slate-900 shadow-sm file:mr-3 file:rounded-xl file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-slate-800"
            />
          </label>
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Prescription photo preview"
              className="max-h-64 w-full rounded-2xl border border-border object-contain bg-surface"
            />
          ) : null}
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Or ask which prescription this is
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={3}
              placeholder="Which prescription is this?"
              className="rounded-2xl border border-border bg-white px-4 py-3 text-sm font-normal text-slate-900 shadow-sm outline-none focus:border-brand/40 focus:shadow-[0_0_0_4px_rgba(31,157,74,0.12)]"
            />
          </label>
          {error ? (
            <div className="rounded-2xl border border-border bg-surface p-3 text-sm text-slate-700">{error}</div>
          ) : null}
          <div>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-brand px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#157a38] disabled:bg-slate-200 disabled:text-slate-500"
            >
              {pending ? "Sending…" : "Notify the pharmacist"}
            </button>
          </div>
        </form>
      ) : null}

      {notice ? (
        <p className="mt-4 text-sm font-medium text-slate-800">
          {notice}{" "}
          <Link href="/replies" className="font-semibold text-brand hover:underline">
            Open the replies panel
          </Link>
        </p>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          Replies stay in their own panel, where you can keep writing back.{" "}
          <Link href="/replies" className="font-semibold text-brand hover:underline">
            Open replies
          </Link>
        </p>
      )}
    </section>
  );
}
