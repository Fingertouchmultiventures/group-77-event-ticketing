import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("expired pending bookings release inventory and advance the waitlist once", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-booking-expiry-"));
  const originalDbPath = process.env.DB_PATH;
  process.env.DB_PATH = path.join(tempDir, "expiry.db");
  const { initDb, db } = await import("../src/lib/db.js");

  try {
    initDb();
    const { expirePendingBookings } = await import("../src/service/bookingExpiryService.js");
    const now = Date.now() + 60 * 60 * 1000;
    db.prepare(`INSERT INTO events (id,organizer_id,title,starts_at,status)
      VALUES ('event-expiry','organizer-77','Expiry Test','2026-12-24T10:00:00','published')`).run();
    db.prepare(`INSERT INTO ticket_tiers
      (id,event_id,name,price_kobo,capacity,sold,is_active)
      VALUES ('tier-expiry','event-expiry','General',500000,3,2,1)`).run();
    db.prepare(`INSERT INTO bookings
      (id,ref,user_id,tier_id,qty,total_kobo,status,created_at,expires_at)
      VALUES ('booking-expiry','G77-EXPIRY','attendee-1','tier-expiry',2,1000000,'pending',?,?)`)
      .run(now - 600000, now - 1);
    db.prepare(`INSERT INTO waitlist (id,tier_id,user_id,position,status)
      VALUES ('wait-1','tier-expiry','attendee-2',1,'waiting'),
             ('wait-2','tier-expiry','attendee-3',2,'waiting')`).run();

    assert.equal(expirePendingBookings(now), 1);
    assert.equal(db.prepare(`SELECT status FROM bookings WHERE id='booking-expiry'`).get().status, "expired");
    assert.equal(db.prepare(`SELECT sold FROM ticket_tiers WHERE id='tier-expiry'`).get().sold, 0);
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id='wait-1'`).get().status, "offered");
    assert.equal(
      db.prepare(`SELECT offered_until FROM waitlist WHERE id='wait-1'`).get().offered_until,
      now + 15 * 60 * 1000,
    );
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id='wait-2'`).get().status, "waiting");

    assert.equal(expirePendingBookings(now), 0);
    assert.equal(db.prepare(`SELECT sold FROM ticket_tiers WHERE id='tier-expiry'`).get().sold, 0);
    assert.equal(db.prepare(`SELECT status FROM waitlist WHERE id='wait-2'`).get().status, "waiting");
  } finally {
    db.close();
    if (originalDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = originalDbPath;
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});
