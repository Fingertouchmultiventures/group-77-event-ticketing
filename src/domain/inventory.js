import { Errors } from "./errors.js";

export function seatsLeft(capacity, sold) {
  return capacity - sold;
}

export function canBook(capacity, sold, qty) {
  if (!Number.isInteger(qty) || qty <= 0) throw Errors.validation("Quantity must be at least 1.");
  return seatsLeft(capacity, sold) >= qty;
}

export function leftAfter(capacity, sold, qty) {
  if (!canBook(capacity, sold, qty)) throw Errors.soldOut();
  return seatsLeft(capacity, sold) - qty;
}

export function moneyToNaira(kobo) {
  return "₦" + (kobo / 100).toLocaleString("en-NG");
}

export function refundFor(totalKobo, daysToEvent) {
  if (daysToEvent > 7) return totalKobo;
  if (daysToEvent >= 2) return Math.floor(totalKobo / 2);
  return 0;
}
