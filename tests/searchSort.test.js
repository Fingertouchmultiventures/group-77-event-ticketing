import test from "node:test";
import assert from "node:assert/strict";
import { mergeSort, sortByLowestPrice, searchEvents } from "../src/lib/sort.js";

const events = [
  { title: "Lekki Food", venue: "Lekki", city: "Lagos", starts_at: "2026-12-12T16:00:00", from_price: 400000, seats_left: 30 },
  { title: "Ibadan Book", venue: "Bodija", city: "Ibadan", starts_at: "2027-01-09T11:00:00", from_price: 0, seats_left: 50 },
];

test("search and lowest price sort", () => {
  assert.equal(searchEvents(events, "Lagos").length, 1);
  assert.equal(sortByLowestPrice(events)[0].title, "Ibadan Book");
});

test("merge sort is stable", () => {
  const result = mergeSort([
    { value: 1, id: "a" },
    { value: 1, id: "b" },
    { value: 0, id: "c" },
  ], (a, b) => a.value - b.value);
  assert.deepEqual(result.map((item) => item.id), ["c", "a", "b"]);
});
