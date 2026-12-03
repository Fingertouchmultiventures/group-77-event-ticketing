export const BookingStatus = { PENDING: "pending", PAID: "paid", CANCELLED: "cancelled", EXPIRED: "expired" };
const allowed = {
  pending: ["paid", "cancelled", "expired"],
  paid: ["cancelled"],
  cancelled: [],
  expired: [],
};

export function canMove(from, to) {
  return allowed[from]?.includes(to) || false;
}

export function moveBooking(booking, to) {
  if (!canMove(booking.status, to)) {
    throw new Error(`Cannot move booking from ${booking.status} to ${to}`);
  }
  booking.status = to;
  return booking;
}
