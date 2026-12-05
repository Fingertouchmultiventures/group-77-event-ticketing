import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("cancellation releases seats once and accepted offers become paid bookings", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-booking-lifecycle-"));
  const previousDbPath = process.env.DB_PATH;
  process.env.DB_PATH = path.join(tempDir, "lifecycle.db");
  const { initDb, db } = await import("../src/lib/db.js");

  try {
    initDb();
    const bookingService = await import("../src/service/bookingService.js");
    const waitlistService = await import("../src/service/waitlistService.js");
    const now = Date.now();
    db.prepare(`INSERT INTO events (id,organizer_id,title,starts_at,status)
      VALUES ('event-lifecycle','organizer-77','Lifecycle Test','2026-12-24T10:00:00','published')`).run();
    for (const [id, capacity] of [["tier-cancel", 4], ["tier-waitlist", 1], ["tier-offer-expiry", 1]]) {
      db.prepare(`INSERT INTO ticket_tiers
        (id,event_id,name,price_kobo,capacity,sold,is_active)
        VALUES (?, 'event-lifecycle','General',500000,?,0,1)`).run(id, capacity);
    }

    const paidBooking = bookingService.createBooking("buyer-1", "tier-cancel", 2);
    bookingService.payBooking(paidBooking.id, "buyer-1");
    assert.equal(db.prepare(`SELECT sold FROM ticket_tiers WHERE id='tier-cancel'`).get().sold, 2);
    assert.equal(bookingService.cancelBooking(paidBooking.id, "buyer-1", 10).refundKobo, 1000000);
    assert.equal(db.prepare(`SELECT sold FROM ticket_tiers WHERE id='tier-cancel'`).get().sold, 0);
    assert.throws(
      () => bookingService.cancelBooking(paidBooking.id, "buyer-1", 10),
      (error) => error.code === "VALIDATION_ERROR",
    );
    assert.equal(db.prepare(`SELECT sold FROM ticket_tiers WHERE id='tier-cancel'`).get().sold, 0);

    const waitlistedBooking = bookingService.createBooking("buyer-2", "tier-waitlist", 1);
    bookingService.payBooking(waitlistedBooking.id, "buyer-2");
    const firstEntry = waitlistService.joinWaitlist("attendee-1", "tier-waitlist");
    const secondEntry = waitlistService.joinWaitlist("attendee-2", "tier-waitlist");
    bookingService.cancelBooking(waitlistedBooking.id, "buyer-2", 10);
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id=?`).get(firstEntry.id).status, "offered");

    const convertedBooking = waitlistService.acceptOffer("attendee-1", firstEntry.id, now);
    assert.equal(convertedBooking.status, "pending");
    assert.equal(db.prepare(`SELECT sold FROM ticket_tiers WHERE id='tier-waitlist'`).get().sold, 1);
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id=?`).get(firstEntry.id).status, "converted");
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id=?`).get(secondEntry.id).status, "waiting");
    bookingService.payBooking(convertedBooking.id, "attendee-1");
    assert.equal(db.prepare(`SELECT status FROM bookings WHERE id=?`).get(convertedBooking.id).status, "paid");

    db.prepare(`INSERT INTO waitlist (id,tier_id,user_id,position,status,offered_until)
      VALUES ('expired-offer','tier-offer-expiry','attendee-3',1,'offered',?)`).run(now - 1);
    db.prepare(`INSERT INTO waitlist (id,tier_id,user_id,position,status)
      VALUES ('next-offer','tier-offer-expiry','attendee-4',2,'waiting')`).run();
    assert.equal(waitlistService.expireOffers(now), 1);
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id='expired-offer'`).get().status, "expired");
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id='next-offer'`).get().status, "offered");
    assert.equal(waitlistService.expireOffers(now), 0);
  } finally {
    db.close();
    if (previousDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = previousDbPath;
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});
