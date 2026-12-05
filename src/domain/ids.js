import { randomUUID } from "node:crypto";

export function newId() {
  return randomUUID();
}

export function newBookingRef() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ123456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `G77-${out}`;
}

export function newMockPaymentRef() {
  return `MOCK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}