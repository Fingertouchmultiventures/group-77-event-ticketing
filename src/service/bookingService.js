import { Errors } from "../domain/errors.js";
import { newId, newBookingRef, newMockPaymentRef } from "../domain/ids.js";
import { refundFor } from "../domain/inventory.js";
import { db } from "../lib/db.js";
import * as bookingsRepo from "../repository/bookingsRepo.js";
import { offerNext } from "./waitlistService.js";

export function createBooking(userId, tierId, qty) {
  const tier = bookingsRepo.getTierById(tierId);
  if (!tier) throw Errors.notFound("Ticket tier");
  if (!Number.isInteger(qty) || qty <= 0) throw Errors.validation("Quantity must be at least 1.");
  if (!bookingsRepo.tryReserveTier(tierId, qty)) throw Errors.soldOut();
  const now = Date.now();
  return bookingsRepo.createBooking({
    id: newId(),
    ref: newBookingRef(),
    userId,
    tierId,
    qty,
    totalKobo: tier.price_kobo * qty,
    status: "pending",
    createdAt: now,
    expiresAt: now + 10 * 60 * 1000,
  });
}

export function payBooking(bookingId, userId) {
  const booking = bookingsRepo.getBookingById(bookingId);
  if (!booking) throw Errors.notFound("Booking");
  if (booking.user_id !== userId) throw Errors.forbidden();
  if (booking.status !== "pending") throw Errors.validation("Only pending bookings can be paid.");
  if (Date.now() > booking.expires_at) {
    bookingsRepo.updateBookingStatus(bookingId, "expired");
    bookingsRepo.releaseTier(booking.tier_id, booking.qty);
    throw Errors.expired();
  }
  db.prepare(`INSERT INTO payments (id, booking_id, mock_ref, amount_kobo, status) VALUES (?,?,?,?,?)`)
    .run(newId(), bookingId, newMockPaymentRef(), booking.total_kobo, "success");
  bookingsRepo.updateBookingStatus(bookingId, "paid");
  return { ...booking, status: "paid" };
}

export function cancelBooking(bookingId, userId, daysToEvent) {
  const booking = bookingsRepo.getBookingById(bookingId);
  if (!booking) throw Errors.notFound("Booking");
  if (booking.user_id !== userId) throw Errors.forbidden();
  if (booking.status === "cancelled") throw Errors.validation("This booking is already cancelled.");
  if (booking.status !== "paid") throw Errors.validation("Only paid bookings can be cancelled.");
  const refundKobo = refundFor(booking.total_kobo, daysToEvent);
  bookingsRepo.updateBookingStatus(bookingId, "cancelled");
  bookingsRepo.releaseTier(booking.tier_id, booking.qty);
  offerNext(booking.tier_id);
  return {
    bookingId,
    refundKobo,
    refundNaira: "₦" + (refundKobo / 100).toLocaleString("en-NG"),
  };
}
