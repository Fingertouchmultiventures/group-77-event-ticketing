import test from "node:test";
import assert from "node:assert/strict";
import { createQueue, joinQueue, nextToOffer, offerTo, expireOffer } from "../src/domain/waitlistQueue.js";

test("waitlist is FIFO", () => {
  const queue = createQueue();
  joinQueue(queue, "ada");
  joinQueue(queue, "bayo");
  assert.equal(nextToOffer(queue).userId, "ada");
});
test("cannot join twice while waiting", () => {
  const queue = createQueue();
  joinQueue(queue, "ada");
  assert.throws(() => joinQueue(queue, "ada"), /ALREADY_IN_WAITLIST/);
});
test("expired offer passes to next", () => {
  const queue = createQueue();
  joinQueue(queue, "ada");
  joinQueue(queue, "bayo");
  offerTo(queue, "ada");
  assert.equal(expireOffer(queue, "ada").userId, "bayo");
});
