import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { eventsData } from "../data/events.js";
import { ticketTiers } from "../data/ticketTiers.js";

test("seed syncs the event and tier catalog and preserves booking history", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-seed-"));
  const dbPath = path.join(tempDir, "test.db");
  process.env.DB_PATH = dbPath;
  const { initDb, db } = await import("../src/lib/db.js");
  initDb();
  db.prepare(`INSERT INTO events (id,organizer_id,title,starts_at,status)
    VALUES (?,?,?,?,?)`).run("evt-abuja-tech", "organizer-77", "Abuja Tech Hangout", "2026-12-19T10:00:00", "published");
  db.prepare(`INSERT INTO ticket_tiers (id,event_id,name,price_kobo,capacity,sold)
    VALUES (?,?,?,?,?,?)`).run("legacy-regular-tier", "evt-abuja-tech", "Regular", 400000, 100, 1);
  db.prepare(`INSERT INTO bookings (id,ref,user_id,tier_id,qty,total_kobo,status,created_at,expires_at)
    VALUES (?,?,?,?,?,?,?,?,?)`).run("legacy-booking", "G77-LEGACY", "user-legacy", "legacy-regular-tier", 1, 400000, "paid", Date.now(), Date.now() + 600000);
  db.prepare(`INSERT INTO events (id,organizer_id,title,venue,city,starts_at,status)
    VALUES (?,?,?,?,?,?,?)`).run("evt-o2-solution-hub", "organizer-77", "Legacy Market Listing", "Old Market Venue", "Old City", "2027-01-16T09:00:00", "published");
  db.prepare(`INSERT INTO ticket_tiers (id,event_id,name,price_kobo,capacity,sold)
    VALUES (?,?,?,?,?,?)`).run("legacy-table-10", "evt-o2-solution-hub", "Table for 10", 8000000, 5, 1);
  db.prepare(`INSERT INTO bookings (id,ref,user_id,tier_id,qty,total_kobo,status,created_at,expires_at)
    VALUES (?,?,?,?,?,?,?,?,?)`).run("legacy-o2-booking", "G77-O2-LEGACY", "user-legacy", "legacy-table-10", 1, 8000000, "paid", Date.now(), Date.now() + 600000);
  db.prepare(`INSERT INTO events (id,organizer_id,title,venue,city,starts_at,status)
    VALUES (?,?,?,?,?,?,?)`).run("evt-obsolete-market", "organizer-77", "Obsolete Demo Market", "Old Venue", "Lagos", "2027-01-16T09:00:00", "published");
  db.prepare(`INSERT INTO ticket_tiers (id,event_id,name,price_kobo,capacity,sold)
    VALUES (?,?,?,?,?,?)`).run("obsolete-market-tier", "evt-obsolete-market", "Legacy tier", 100000, 10, 0);
  db.close();

  try {
    for (let run = 0; run < 2; run++) {
      const result = spawnSync(process.execPath, ["scripts/seed.js"], {
        cwd: process.cwd(),
        env: { ...process.env, DB_PATH: dbPath },
        encoding: "utf8",
      });
      assert.equal(result.status, 0, result.stderr);
    }

    const seededDb = new DatabaseSync(dbPath);
    const publishedEvents = seededDb.prepare(`SELECT COUNT(*) AS count FROM events WHERE status='published'`).get().count;
    const activeTiers = seededDb.prepare(`SELECT COUNT(*) AS count FROM ticket_tiers WHERE is_active=1`).get().count;
    const activeTierNames = seededDb.prepare(`SELECT event_id,name FROM ticket_tiers WHERE is_active=1`)
      .all().map((tier) => `${tier.event_id}:${tier.name}`).sort();
    const movedTier = seededDb.prepare(`SELECT event_id FROM ticket_tiers WHERE id=?`).get("legacy-regular-tier").event_id;
    const preservedBooking = seededDb.prepare(`SELECT tier_id FROM bookings WHERE id=?`).get("legacy-booking").tier_id;
    const o2Event = seededDb.prepare(`SELECT title,venue,city FROM events WHERE id=?`).get("evt-o2-solution-hub");
    const legacyTierActive = seededDb.prepare(`SELECT is_active FROM ticket_tiers WHERE id=?`).get("legacy-table-10").is_active;
    const o2BookingTier = seededDb.prepare(`SELECT tier_id FROM bookings WHERE id=?`).get("legacy-o2-booking").tier_id;
    const obsoleteEventStatus = seededDb.prepare(`SELECT status FROM events WHERE id=?`).get("evt-obsolete-market").status;
    const obsoleteTierActive = seededDb.prepare(`SELECT is_active FROM ticket_tiers WHERE id=?`).get("obsolete-market-tier").is_active;
    seededDb.close();

    const expectedTierNames = eventsData.flatMap((event) => event.tierIds.map((tierId) => {
      const tier = ticketTiers.find((candidate) => candidate.id === tierId);
      return `${event.id}:${tier.name}`;
    })).sort();
    assert.equal(publishedEvents, 6);
    assert.equal(activeTiers, 22);
    assert.deepEqual(activeTierNames, expectedTierNames);
    assert.equal(movedTier, "evt-dsa-tech-masterclass");
    assert.equal(preservedBooking, "legacy-regular-tier");
    assert.equal(o2Event.title, "O2 Solution Hub Launching");
    assert.equal(o2Event.venue, "CAFE One Marina");
    assert.equal(o2Event.city, "Lagos");
    assert.equal(legacyTierActive, 0);
    assert.equal(o2BookingTier, "legacy-table-10");
    assert.equal(obsoleteEventStatus, "archived");
    assert.equal(obsoleteTierActive, 0);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});
