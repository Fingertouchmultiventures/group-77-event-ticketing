import { createHmac } from "node:crypto";

const secret = process.env.QR_SECRET || "group77-qr-secret-change-me";

export function makeQrPayload(bookingRef, eventId) {
  const data = `${bookingRef}.${eventId}`;
  const signature = createHmac("sha256", secret).update(data).digest("hex").slice(0, 24);
  return `${data}.${signature}`;
}

export function checkQrPayload(qr) {
  if (!qr) return null;
  const parts = qr.split(".");
  if (parts.length !== 3) return null;
  const [bookingRef, eventId, signature] = parts;
  const expected = createHmac("sha256", secret).update(`${bookingRef}.${eventId}`).digest("hex").slice(0, 24);
  if (signature !== expected) return null;
  return { bookingRef, eventId };
}
