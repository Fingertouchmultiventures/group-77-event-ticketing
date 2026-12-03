import test from "node:test";
import assert from "node:assert/strict";
import { canMove, moveBooking } from "../src/domain/bookingState.js";

test("booking state machine", () => {
  assert.equal(canMove("pending", "paid"), true);
  assert.equal(canMove("paid", "pending"), false);
  assert.equal(canMove("pending", "expired"), true);
  assert.throws(() => moveBooking({ status: "paid" }, "paid"), /Cannot move/);
});
