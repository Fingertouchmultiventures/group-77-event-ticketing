import test from "node:test";
import assert from "node:assert/strict";
import { seatsLeft, canBook, leftAfter, refundFor, moneyToNaira } from "../src/domain/inventory.js";

test("seatsLeft", () => assert.equal(seatsLeft(10, 2), 8));
test("canBook validates quantity", () => {
  assert.throws(() => canBook(10, 0, 0), /Quantity/);
  assert.equal(canBook(10, 9, 1), true);
  assert.equal(canBook(10, 9, 2), false);
});
test("leftAfter and sold out", () => {
  assert.equal(leftAfter(10, 0, 2), 8);
  assert.throws(() => leftAfter(1, 1, 1), (error) => error.code === "SOLD_OUT");
});
test("refund policy", () => {
  assert.equal(refundFor(500000, 10), 500000);
  assert.equal(refundFor(500000, 7), 250000);
  assert.equal(refundFor(500000, 2), 250000);
  assert.equal(refundFor(500000, 1), 0);
});
test("money formatting", () => assert.equal(moneyToNaira(500000), "₦5,000"));
