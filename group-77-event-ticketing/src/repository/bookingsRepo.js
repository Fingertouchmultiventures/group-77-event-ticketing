import { db } from "../lib/db.js";

export function tryReserveTier(tierId, qty) {
  return db.prepare(`UPDATE ticket_tiers SET sold = sold + ? WHERE id = ? AND is_active = 1 AND (capacity - sold) >= ?`)
    .run(qty, tierId, qty).changes === 1;
}

export function releaseTier(tierId, qty) {
  db.prepare(`UPDATE ticket_tiers SET sold = sold - ? WHERE id = ?`).run(qty, tierId);
}

export function createBooking(booking) {
  db.prepare(`INSERT INTO bookings (id, ref, user_id, tier_id, qty, total_kobo, status, created_at, expires_at)
    VALUES (?,?,?,?,?,?,?,?,?)`).run(
      booking.id, booking.ref, booking.userId, booking.tierId, booking.qty,
      booking.totalKobo, booking.status, booking.createdAt, booking.expiresAt,
    );
  return booking;
}

export function getBookingById(id) {
  return db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) || null;
}

export function updateBookingStatus(id, status) {
  db.prepare(`UPDATE bookings SET status = ? WHERE id = ?`).run(status, id);
}

export function getTierById(id) {
  return db.prepare(`SELECT t.* FROM ticket_tiers t JOIN events e ON e.id=t.event_id
    WHERE t.id = ? AND t.is_active = 1 AND e.status = 'published'`).get(id) || null;
}

export function getMyBookings(userId) {
  return db.prepare(`SELECT b.*, e.title, e.starts_at, e.venue, t.name AS tier_name
    FROM bookings b JOIN ticket_tiers t ON t.id = b.tier_id
    JOIN events e ON e.id = t.event_id
    WHERE b.user_id = ? ORDER BY b.created_at DESC`).all(userId);
}
