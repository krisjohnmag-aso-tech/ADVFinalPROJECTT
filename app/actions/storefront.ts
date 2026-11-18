"use server";

import {
  placeOnlineOrder,
  upsertCustomer,
  type StorefrontOrderLine,
} from "@/lib/storefront/mysql";

export type StorefrontActionResult =
  | { ok: true; customerId?: number; saleId?: number; receiptNo?: string; total?: number }
  | { ok: false; error: string };

export async function syncCustomerToMysql(input: {
  name: string;
  email: string;
  firebaseUid?: string;
  phone?: string;
}): Promise<StorefrontActionResult> {
  try {
    const customerId = await upsertCustomer({
      fullName: input.name,
      email: input.email,
      firebaseUid: input.firebaseUid,
      contactNo: input.phone,
    });
    return { ok: true, customerId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save customer to MySQL.";
    return { ok: false, error: message };
  }
}

export async function placeStorefrontOrder(input: {
  name: string;
  email: string;
  firebaseUid?: string;
  phone?: string;
  address: string;
  paymentMethod: string;
  notes?: string;
  lines: StorefrontOrderLine[];
}): Promise<StorefrontActionResult> {
  try {
    const customerId = await upsertCustomer({
      fullName: input.name,
      email: input.email,
      firebaseUid: input.firebaseUid,
      contactNo: input.phone,
    });
    const sale = await placeOnlineOrder({
      customerId,
      fullName: input.name,
      email: input.email,
      address: input.address,
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      lines: input.lines,
    });
    return {
      ok: true,
      customerId,
      saleId: sale.saleId,
      receiptNo: sale.receiptNo,
      total: sale.total,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not place order in MySQL.";
    return { ok: false, error: message };
  }
}
