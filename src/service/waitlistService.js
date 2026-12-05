import { Errors } from "../domain/errors.js";
import { newId, newBookingRef } from "../domain/ids.js";
import { db } from "../lib/db.js";

export function joinWaitlist(userId, tierId) {
  const tier = db.prepare(`SELECT t.* FROM ticket_tiers t JOIN events e ON e.id=t.event_id
    WHERE t.id = ? AND t.is_active = 1 AND e.status = 'published'`).get(tierId);
  if (!tier) {
    throw Errors.notFound("Ticket tier");
  }
  if (tier.capacity - tier.sold > 0) throw Errors.notSoldOut();
  if (db.prepare(`SELECT id FROM waitlist WHERE tier_id = ? AND user_id = ? AND status IN ('waiting','offered')`).get(tierId, userId)) {
    throw Errors.alreadyInWaitlist();
  }
  const row = db.prepare(`SELECT MAX(position) AS maxPos FROM waitlist WHERE tier_id = ?`).get(tierId);
  const position = (row?.maxPos || 0) + 1;
  const id = newId();
  db.prepare(`INSERT INTO waitlist (id, tier_id, user_id, position, status) VALUES (?,?,?,?, 'waiting')`)
    .run(id, tierId, userId, position);
  return { id, tierId, userId, position, status: "waiting" };
}

export function offerNext(tierId, now = Date.now()) {
  const next = db.prepare(`SELECT * FROM waitlist WHERE tier_id = ? AND status = 'waiting' ORDER BY position ASC LIMIT 1`).get(tierId);
  if (!next) return null;
  const offeredUntil = now + 15 * 60 * 1000;
  const updated = db.prepare(`UPDATE waitlist SET status = 'offered', offered_until = ? WHERE id = ? AND status = 'waiting'`)
    .run(offeredUntil, next.id);
  if (updated.changes !== 1) return null;
  return { ...next, status: "offered", offered_until: offeredUntil };
}

export function expireOffers(now = Date.now()) {
  db.exec("BEGIN IMMEDIATE");
  let expiredCount = 0;
  try {
    const expired = db.prepare(`SELECT * FROM waitlist WHERE status = 'offered' AND offered_until < ?`).all(now);
    for (const entry of expired) {
      const updated = db.prepare(
        `UPDATE waitlist SET status = 'expired' WHERE id = ? AND status = 'offered' AND offered_until < ?`,
      ).run(entry.id, now);
      if (updated.changes !== 1) continue;
      offerNext(entry.tier_id, now);
      expiredCount++;
    }
    db.exec("COMMIT");
    return expiredCount;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function acceptOffer(userId, entryId, now = Date.now()) {
  db.exec("BEGIN IMMEDIATE");
  let expiredOffer = false;
  let booking;
  try {
    const entry = db.prepare(`SELECT * FROM waitlist WHERE id=? AND user_id=?`).get(entryId, userId);
    if (!entry) throw Errors.notFound("Waitlist offer");
    if (entry.status !== "offered") {
      throw entry.status === "expired" ? Errors.offerExpired() : Errors.expired();
    }
    if (entry.offered_until < now) {
      db.prepare(`UPDATE waitlist SET status='expired' WHERE id=? AND status='offered'`).run(entry.id);
      offerNext(entry.tier_id, now);
      expiredOffer = true;
    } else {
      const tier = db.prepare(`SELECT * FROM ticket_tiers WHERE id=?`).get(entry.tier_id);
      if (!tier) throw Errors.notFound("Ticket tier");
      const reserved = db.prepare(`UPDATE ticket_tiers SET sold=sold+1 WHERE id=? AND sold<capacity`)
        .run(entry.tier_id);
      if (reserved.changes !== 1) throw Errors.soldOut();
      booking = {
        id: newId(),
        ref: newBookingRef(),
        userId,
        tierId: entry.tier_id,
        qty: 1,
        totalKobo: tier.price_kobo,
        status: "pending",
        createdAt: now,
        expiresAt: now + 10 * 60 * 1000,
      };
      db.prepare(`INSERT INTO bookings (id,ref,user_id,tier_id,qty,total_kobo,status,created_at,expires_at)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(
        booking.id, booking.ref, userId, entry.tier_id, 1, tier.price_kobo,
        "pending", now, booking.expiresAt,
      );
      const updated = db.prepare(`UPDATE waitlist SET status='converted' WHERE id=? AND status='offered'`)
        .run(entry.id);
      if (updated.changes !== 1) throw Errors.offerExpired();
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  if (expiredOffer) throw Errors.offerExpired();
  return booking;
}
