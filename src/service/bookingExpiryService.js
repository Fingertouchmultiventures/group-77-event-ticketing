import { db } from "../lib/db.js";
import { offerNext } from "./waitlistService.js";

export function expirePendingBookings(now = Date.now()) {
  db.exec("BEGIN IMMEDIATE");
  let expiredCount = 0;
  try {
    const expiredBookings = db.prepare(
      `SELECT * FROM bookings WHERE status='pending' AND expires_at < ?`,
    ).all(now);
    const expireBooking = db.prepare(
      `UPDATE bookings SET status='expired' WHERE id=? AND status='pending' AND expires_at < ?`,
    );
    const releaseInventory = db.prepare(
      `UPDATE ticket_tiers SET sold=sold-? WHERE id=? AND sold>=?`,
    );

    for (const booking of expiredBookings) {
      if (expireBooking.run(booking.id, now).changes !== 1) continue;
      if (releaseInventory.run(booking.qty, booking.tier_id, booking.qty).changes !== 1) {
        throw new Error(`Could not release inventory for expired booking ${booking.id}.`);
      }
      offerNext(booking.tier_id, now);
      expiredCount++;
    }

    db.exec("COMMIT");
    return expiredCount;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
