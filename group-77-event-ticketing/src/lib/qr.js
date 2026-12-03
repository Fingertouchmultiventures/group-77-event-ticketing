import { createHmac, timingSafeEqual } from "node:crypto";

const secret = process.env.QR_SECRET || (process.env.NODE_ENV === "production" ? "" : "group77-qr-secret-change-me");
if (process.env.NODE_ENV === "production" && !secret) {
  throw new Error("QR_SECRET is required in production.");
}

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
  const supplied = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (supplied.length !== expectedBuffer.length || !timingSafeEqual(supplied, expectedBuffer)) return null;
  return { bookingRef, eventId };
}
