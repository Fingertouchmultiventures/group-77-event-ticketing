import { Errors } from "../domain/errors.js";
import { newId } from "../domain/ids.js";
import { db } from "../lib/db.js";

export function joinWaitlist(userId, tierId) {
  if (!db.prepare(`SELECT * FROM ticket_tiers WHERE id = ?`).get(tierId)) {
    throw Errors.notFound("Ticket tier");
  }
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

export function offerNext(tierId) {
  const next = db.prepare(`SELECT * FROM waitlist WHERE tier_id = ? AND status = 'waiting' ORDER BY position ASC LIMIT 1`).get(tierId);
  if (!next) return null;
  const offeredUntil = Date.now() + 15 * 60 * 1000;
  db.prepare(`UPDATE waitlist SET status = 'offered', offered_until = ? WHERE id = ?`).run(offeredUntil, next.id);
  return { ...next, status: "offered", offered_until: offeredUntil };
}

export function expireOffers() {
  const expired = db.prepare(`SELECT * FROM waitlist WHERE status = 'offered' AND offered_until < ?`).all(Date.now());
  for (const entry of expired) {
    db.prepare(`UPDATE waitlist SET status = 'expired' WHERE id = ?`).run(entry.id);
    offerNext(entry.tier_id);
  }
  return expired.length;
}
