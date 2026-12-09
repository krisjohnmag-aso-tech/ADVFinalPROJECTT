"use server";

import { revalidatePath } from "next/cache";
import { requireStaffSession } from "@/lib/admin/auth";
import {
  addCustomerPrescriptionMessage,
  answerPrescriptionRequest as savePrescriptionAnswer,
  createPrescriptionRequest,
  listCustomerPrescriptionRequests,
  type PrescriptionRequest,
} from "@/lib/storefront/prescriptions";

export type PrescriptionActionResult =
  | { ok: true; requestId?: number; requests?: PrescriptionRequest[] }
  | { ok: false; error: string };

function failure(error: unknown, fallback: string): PrescriptionActionResult {
  const message = error instanceof Error ? error.message : fallback;
  return { ok: false, error: message };
}

export async function submitPrescriptionRequest(formData: FormData): Promise<PrescriptionActionResult> {
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const firebaseUid = String(formData.get("firebaseUid") ?? "");
  const question = String(formData.get("question") ?? "");
  const image = formData.get("image");
  try {
    const requestId = await createPrescriptionRequest({
      name,
      email,
      firebaseUid,
      question,
      image: image instanceof File ? image : null,
    });
    revalidatePath("/staff");
    revalidatePath("/staff/prescriptions");
    revalidatePath("/replies");
    const requests = await listCustomerPrescriptionRequests({
      email,
      firebaseUid,
    });
    return { ok: true, requestId, requests };
  } catch (error) {
    return failure(error, "Could not send the prescription to the pharmacist.");
  }
}

export async function loadMyPrescriptionRequests(input: {
  email: string;
  firebaseUid?: string;
}): Promise<PrescriptionActionResult> {
  try {
    const requests = await listCustomerPrescriptionRequests(input);
    return { ok: true, requests };
  } catch (error) {
    return failure(error, "Could not load prescription replies.");
  }
}

export async function replyToPrescriptionRequest(
  _state: { error?: string; ok?: boolean } | null,
  formData: FormData,
): Promise<{ error?: string; ok?: boolean }> {
  const session = await requireStaffSession();
  const requestId = Number(formData.get("requestId"));
  const medicineName = String(formData.get("medicineName") ?? "");
  const answer = String(formData.get("answer") ?? "");
  try {
    await savePrescriptionAnswer({
      requestId,
      medicineName,
      answer,
      pharmacistName: session.full_name,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send the reply.";
    return { error: message };
  }
  revalidatePath("/staff");
  revalidatePath("/staff/prescriptions");
  revalidatePath("/replies");
  return { ok: true };
}

export async function replyToPharmacist(formData: FormData): Promise<PrescriptionActionResult> {
  const requestId = Number(formData.get("requestId"));
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const firebaseUid = String(formData.get("firebaseUid") ?? "");
  const body = String(formData.get("body") ?? "");
  const image = formData.get("image");
  try {
    await addCustomerPrescriptionMessage({
      requestId,
      name,
      email,
      firebaseUid,
      body,
      image: image instanceof File ? image : null,
    });
    revalidatePath("/staff");
    revalidatePath("/staff/prescriptions");
    revalidatePath("/replies");
    const requests = await listCustomerPrescriptionRequests({ email, firebaseUid });
    return { ok: true, requests };
  } catch (error) {
    return failure(error, "Could not send your message.");
  }
}
