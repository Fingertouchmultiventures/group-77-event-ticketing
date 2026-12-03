import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, checkPassword, makeToken, readToken } from "../src/lib/auth.js";
import { makeQrPayload, checkQrPayload } from "../src/lib/qr.js";

test("password hash, token, and QR signature", () => {
  const hash = hashPassword("password123");
  assert.equal(checkPassword("password123", hash), true);
  assert.equal(checkPassword("wrong", hash), false);
  const token = makeToken({ id: "u1", role: "attendee" });
  assert.equal(readToken(token).userId, "u1");
  assert.equal(readToken(token + "x"), null);
  const qr = makeQrPayload("G77-ABC123", "event1");
  assert.equal(checkQrPayload(qr).bookingRef, "G77-ABC123");
  assert.equal(checkQrPayload("G77-ABC123.event1.fake"), null);
});
