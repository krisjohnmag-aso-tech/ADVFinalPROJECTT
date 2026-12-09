"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../auth/AuthProvider";
import { submitPrescriptionRequest } from "@/app/actions/prescriptions";

export function ReceiptImageButton() {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function clearImage() {
    setImage(null);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    const fileInput = formRef.current?.querySelector<HTMLInputElement>('input[type="file"]');
    if (fileInput) fileInput.value = "";
  }

  function onImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setImage(file);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setError("Sign in before sending a receipt to the pharmacist.");
      return;
    }
    if (!image && question.trim().length < 8) {
      setError("Add a photo, or write what you need help with.");
      return;
    }
    setPending(true);
    setError(null);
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
    router.push("/replies");
  }

  return (
    <div ref={rootRef} className="relative z-40">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setError(null);
        }}
        className="inline-flex h-10 items-center rounded-2xl border border-border bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
      >
        Add Receipt Image
      </button>
      {open ? (
        <form
          ref={formRef}
          onSubmit={onSubmit}
          className="absolute right-0 z-40 mt-2 w-[min(18.5rem,calc(100vw-2rem))] rounded-3xl border border-border bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.14)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Receipt photo</p>
              <p className="mt-0.5 text-xs leading-5 text-slate-500">
                The conversation continues in the replies panel.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <label className="mt-3 flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-surface text-center hover:border-brand">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onImageChange}
              className="sr-only"
            />
            {previewUrl ? (
              <img src={previewUrl} alt="Receipt preview" className="max-h-36 w-full object-contain" />
            ) : (
              <span className="px-4 py-7">
                <span className="block text-sm font-semibold text-slate-800">Choose a photo</span>
                <span className="mt-1 block text-xs text-slate-500">JPG, PNG, or WEBP</span>
              </span>
            )}
          </label>
          {image ? (
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
              <span className="truncate">{image.name}</span>
              <button type="button" onClick={clearImage} className="shrink-0 font-semibold text-slate-700 hover:underline">
                Remove
              </button>
            </div>
          ) : null}
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="What do you need help with?"
            className="mt-3 w-full rounded-2xl border border-border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-brand/40 focus:shadow-[0_0_0_4px_rgba(31,157,74,0.12)]"
          />
          {error ? <p className="mt-2 text-xs font-medium text-slate-600">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-2xl bg-brand text-sm font-semibold text-white shadow-sm hover:bg-[#157a38] disabled:bg-slate-200 disabled:text-slate-500"
          >
            {pending ? "Sending…" : "Send"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
