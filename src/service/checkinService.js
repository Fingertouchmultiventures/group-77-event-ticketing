import { Errors } from "../domain/errors.js";
import { newId } from "../domain/ids.js";
import { checkQrPayload, makeQrPayload } from "../lib/qr.js";
import { db } from "../lib/db.js";

export function qrForBooking(booking) {
  const row = db.prepare(`SELECT e.id AS event_id
    FROM bookings b JOIN ticket_tiers t ON t.id = b.tier_id
    JOIN events e ON e.id = t.event_id WHERE b.id = ?`).get(booking.id);
  return makeQrPayload(booking.ref, row.event_id);
}

export function scanQr(qr, staffId) {
  const parsed = checkQrPayload(qr);
  if (!parsed) throw Errors.badSignature();
  const booking = db.prepare(`SELECT b.*, e.id AS event_id
    FROM bookings b JOIN ticket_tiers t ON t.id=b.tier_id
    JOIN events e ON e.id=t.event_id WHERE b.ref = ?`).get(parsed.bookingRef);
  if (!booking) throw Errors.notFound("Booking");
  if (booking.event_id !== parsed.eventId) throw Errors.badSignature();
  const assigned = db.prepare(`SELECT 1 FROM staff_assignments WHERE event_id = ? AND staff_id = ?`)
    .get(booking.event_id, staffId);
  if (!assigned) throw Errors.notAssigned();
  if (booking.status !== "paid") throw Errors.validation("Only paid tickets can be checked in.");
  if (db.prepare(`SELECT * FROM checkins WHERE booking_id = ?`).get(booking.id)) {
    throw Errors.alreadyCheckedIn();
  }
  const scannedAt = Date.now();
  const inserted = db.prepare(`INSERT OR IGNORE INTO checkins (id, booking_id, staff_id, scanned_at) VALUES (?,?,?,?)`)
    .run(newId(), booking.id, staffId, scannedAt);
  if (inserted.changes !== 1) throw Errors.alreadyCheckedIn();
  const info = db.prepare(`SELECT e.title, e.starts_at, t.name AS tier_name, u.name AS attendee_name
    FROM bookings b JOIN ticket_tiers t ON t.id = b.tier_id
    JOIN events e ON e.id = t.event_id JOIN users u ON u.id = b.user_id
    WHERE b.id = ?`).get(booking.id);
  return { bookingId: booking.id, ref: booking.ref, ...info, scannedAt };
}
