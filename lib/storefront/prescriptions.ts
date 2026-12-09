import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import type { RowDataPacket } from "mysql2/promise";
import { mysqlExecute, mysqlQuery } from "@/lib/mysql";
import { ensureMysqlStorefrontReady, upsertCustomer } from "@/lib/storefront/mysql";

export type PrescriptionMessage = {
  messageId: number;
  senderRole: "customer" | "pharmacist";
  senderName: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
};

export type PrescriptionRequest = {
  requestId: number;
  customerName: string;
  customerEmail: string;
  question: string;
  imageUrl: string | null;
  status: "pending" | "answered";
  medicineName: string | null;
  answer: string | null;
  answeredByName: string | null;
  createdAt: string;
  answeredAt: string | null;
  messages: PrescriptionMessage[];
};

type MessageRow = RowDataPacket & {
  message_id: number;
  request_id: number;
  sender_role: string;
  sender_name: string;
  body: string;
  image_path: string | null;
  created_at: string;
};

type PrescriptionRow = RowDataPacket & {
  request_id: number;
  customer_name: string;
  customer_email: string;
  question: string;
  image_path: string | null;
  status: string;
  medicine_name: string | null;
  answer: string | null;
  answered_by_name: string | null;
  created_at: string;
  answered_at: string | null;
};

function mapRequest(row: PrescriptionRow): PrescriptionRequest {
  return {
    requestId: Number(row.request_id),
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    question: row.question,
    imageUrl: row.image_path,
    status: row.status === "answered" ? "answered" : "pending",
    medicineName: row.medicine_name,
    answer: row.answer,
    answeredByName: row.answered_by_name,
    createdAt: String(row.created_at),
    answeredAt: row.answered_at ? String(row.answered_at) : null,
    messages: [],
  };
}

function mapMessage(row: MessageRow): PrescriptionMessage {
  return {
    messageId: Number(row.message_id),
    senderRole: row.sender_role === "pharmacist" ? "pharmacist" : "customer",
    senderName: row.sender_name,
    body: row.body,
    imageUrl: row.image_path,
    createdAt: String(row.created_at),
  };
}

async function attachMessages(requests: PrescriptionRequest[]) {
  if (requests.length === 0) return requests;
  const ids = requests.map((request) => request.requestId);
  const placeholders = ids.map(() => "?").join(", ");
  const rows = await mysqlQuery<MessageRow[]>(
    `SELECT message_id, request_id, sender_role, sender_name, body, image_path, created_at
     FROM prescription_messages
     WHERE request_id IN (${placeholders})
     ORDER BY message_id ASC`,
    ids,
  );
  const grouped = new Map<number, PrescriptionMessage[]>();
  for (const row of rows) {
    const requestId = Number(row.request_id);
    const list = grouped.get(requestId) ?? [];
    list.push(mapMessage(row));
    grouped.set(requestId, list);
  }
  return requests.map((request) => ({
    ...request,
    messages: grouped.get(request.requestId) ?? [],
  }));
}

const requestColumns = `
  request_id, customer_name, customer_email, question, image_path, status,
  medicine_name, answer, answered_by_name, created_at, answered_at
`;

const imageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

async function savePrescriptionImage(file: File) {
  const extension = imageTypes.get(file.type);
  if (!extension) {
    throw new Error("Use a JPG, PNG, or WEBP photo of the prescription.");
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("That photo is too large. Use one under 4 MB.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const directory = path.join(process.cwd(), "public", "uploads", "prescriptions");
  await mkdir(directory, { recursive: true });
  const filename = `${Date.now()}-${randomBytes(8).toString("hex")}.${extension}`;
  await writeFile(path.join(directory, filename), bytes);
  return `/uploads/prescriptions/${filename}`;
}

export async function createPrescriptionRequest(input: {
  name: string;
  email: string;
  firebaseUid?: string | null;
  question: string;
  image?: File | null;
}) {
  const image = input.image && input.image.size > 0 ? input.image : null;
  let question = input.question.trim();
  if (!question && image) question = "Which prescription is this?";
  if (!question && !image) {
    throw new Error("Add a photo of the prescription, or ask which prescription it is.");
  }
  if (!image && question.length < 8) {
    throw new Error("Ask which prescription it is, or add a photo so the pharmacist can see it.");
  }
  if (question.length > 2000) {
    throw new Error("Keep the prescription note under 2000 characters.");
  }
  const customerId = await upsertCustomer({
    fullName: input.name,
    email: input.email,
    firebaseUid: input.firebaseUid,
  });
  const imagePath = image ? await savePrescriptionImage(image) : null;

  const result = await mysqlExecute(
    `INSERT INTO prescription_requests
      (customer_id, customer_name, customer_email, firebase_uid, question, image_path, status)
     VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
    [
      customerId,
      input.name.trim(),
      input.email.trim().toLowerCase(),
      input.firebaseUid?.trim() || null,
      question,
      imagePath,
    ],
  );
  const requestId = Number(result.insertId);
  await mysqlExecute(
    `INSERT INTO prescription_messages
      (request_id, sender_role, sender_name, body, image_path)
     VALUES (?, 'customer', ?, ?, ?)`,
    [requestId, input.name.trim().slice(0, 100), question, imagePath],
  );

  return requestId;
}

export async function listCustomerPrescriptionRequests(input: {
  email: string;
  firebaseUid?: string | null;
}) {
  await ensureMysqlStorefrontReady();
  const email = input.email.trim().toLowerCase();
  const firebaseUid = input.firebaseUid?.trim() || "";
  const rows = await mysqlQuery<PrescriptionRow[]>(
    `SELECT ${requestColumns}
     FROM prescription_requests
     WHERE customer_email = ? OR (? <> '' AND firebase_uid = ?)
     ORDER BY request_id DESC`,
    [email, firebaseUid, firebaseUid],
  );
  return attachMessages(rows.map(mapRequest));
}

export async function listPrescriptionRequests() {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<PrescriptionRow[]>(
    `SELECT ${requestColumns}
     FROM prescription_requests
     ORDER BY status = 'pending' DESC, request_id DESC`,
  );
  return attachMessages(rows.map(mapRequest));
}

export async function countPendingPrescriptionRequests() {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<RowDataPacket[]>(
    "SELECT COUNT(*) AS c FROM prescription_requests WHERE status = 'pending'",
  );
  return Number(rows[0]?.c ?? 0);
}

async function insertMessage(input: {
  requestId: number;
  senderRole: "customer" | "pharmacist";
  senderName: string;
  body: string;
  imagePath?: string | null;
}) {
  const body = input.body.trim();
  if (!body && !input.imagePath) {
    throw new Error("Write a message before sending.");
  }
  if (body.length > 2000) {
    throw new Error("Keep the message under 2000 characters.");
  }
  await mysqlExecute(
    `INSERT INTO prescription_messages
      (request_id, sender_role, sender_name, body, image_path)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.requestId,
      input.senderRole,
      input.senderName.trim().slice(0, 100) || (input.senderRole === "pharmacist" ? "Pharmacist" : "Customer"),
      body || "Photo attached.",
      input.imagePath ?? null,
    ],
  );
}

export async function addCustomerPrescriptionMessage(input: {
  requestId: number;
  email: string;
  firebaseUid?: string | null;
  name: string;
  body: string;
  image?: File | null;
}) {
  await ensureMysqlStorefrontReady();
  if (!Number.isInteger(input.requestId) || input.requestId <= 0) {
    throw new Error("That conversation was not found.");
  }
  const email = input.email.trim().toLowerCase();
  const firebaseUid = input.firebaseUid?.trim() || "";
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT request_id FROM prescription_requests
     WHERE request_id = ? AND (customer_email = ? OR (? <> '' AND firebase_uid = ?))`,
    [input.requestId, email, firebaseUid, firebaseUid],
  );
  if (rows.length === 0) {
    throw new Error("That conversation was not found.");
  }
  const image = input.image && input.image.size > 0 ? input.image : null;
  const imagePath = image ? await savePrescriptionImage(image) : null;
  await insertMessage({
    requestId: input.requestId,
    senderRole: "customer",
    senderName: input.name,
    body: input.body,
    imagePath,
  });
  await mysqlExecute(
    "UPDATE prescription_requests SET status = 'pending' WHERE request_id = ?",
    [input.requestId],
  );
}

export async function answerPrescriptionRequest(input: {
  requestId: number;
  medicineName: string;
  answer: string;
  pharmacistName: string;
}) {
  await ensureMysqlStorefrontReady();
  const medicineName = input.medicineName.trim();
  const answer = input.answer.trim();
  if (!Number.isInteger(input.requestId) || input.requestId <= 0) {
    throw new Error("That prescription request was not found.");
  }
  if (!answer) {
    throw new Error("Write a reply before sending.");
  }
  if (medicineName.length > 0 && medicineName.length < 2) {
    throw new Error("Enter the full medicine name, or leave it blank.");
  }

  const existing = await mysqlQuery<RowDataPacket[]>(
    "SELECT request_id FROM prescription_requests WHERE request_id = ?",
    [input.requestId],
  );
  if (existing.length === 0) {
    throw new Error("That prescription request was not found.");
  }

  await insertMessage({
    requestId: input.requestId,
    senderRole: "pharmacist",
    senderName: input.pharmacistName,
    body: medicineName ? `This is ${medicineName}. ${answer}` : answer,
  });
  await mysqlExecute(
    `UPDATE prescription_requests
     SET status = 'answered',
         medicine_name = COALESCE(NULLIF(?, ''), medicine_name),
         answer = ?,
         answered_by_name = ?,
         answered_at = NOW()
     WHERE request_id = ?`,
    [medicineName.slice(0, 150), answer.slice(0, 2000), input.pharmacistName.slice(0, 100), input.requestId],
  );
}
