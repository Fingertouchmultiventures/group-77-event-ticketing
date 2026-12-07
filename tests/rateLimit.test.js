import test from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit, pruneRateLimits, resetRateLimits, clientIp } from "../src/lib/rateLimit.js";

test("rate limiter blocks after the limit and recovers when the window ends", () => {
  resetRateLimits();
  const start = 1_000_000;
  for (let i = 0; i < 3; i += 1) {
    assert.equal(checkRateLimit("ip-1", 3, 60000, start).allowed, true);
  }
  const blocked = checkRateLimit("ip-1", 3, 60000, start + 1000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 59);
  assert.equal(checkRateLimit("ip-2", 3, 60000, start + 1000).allowed, true);
  assert.equal(checkRateLimit("ip-1", 3, 60000, start + 60000).allowed, true);
});

test("pruning removes expired buckets and client IP prefers the forwarded address", () => {
  resetRateLimits();
  checkRateLimit("old", 1, 1000, 0);
  pruneRateLimits(5000);
  assert.equal(checkRateLimit("old", 1, 1000, 5000).remaining, 0);
  assert.equal(clientIp({ headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" }, socket: {} }), "1.2.3.4");
  assert.equal(clientIp({ headers: {}, socket: { remoteAddress: "9.9.9.9" } }), "9.9.9.9");
});
