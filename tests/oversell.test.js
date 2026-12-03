import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("50 competing bookings sell the last seat exactly once", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-oversell-"));
  const dbPath = path.join(tempDir, "test.db");
  process.env.DB_PATH = dbPath;

  const [{ initDb, db }, { createBooking }] = await Promise.all([
    import("../src/lib/db.js"),
    import("../src/service/bookingService.js"),
  ]);
  initDb();
  db.prepare(`INSERT INTO events (id, organizer_id, title, starts_at, status) VALUES (?,?,?,?,?)`)
    .run("event-test", "organizer-test", "Last Seat Event", "2027-01-01T10:00:00", "published");
  db.prepare(`INSERT INTO ticket_tiers (id, event_id, name, price_kobo, capacity, sold) VALUES (?,?,?,?,?,?)`)
    .run("tier-last", "event-test", "Regular", 400000, 1, 0);

  const results = await Promise.all(Array.from({ length: 50 }, (_, index) =>
    Promise.resolve().then(() => {
      try {
        return { ok: true, booking: createBooking(`attendee-${index}`, "tier-last", 1) };
      } catch (error) {
        return { ok: false, code: error.code };
      }
    }),
  ));

  assert.equal(results.filter((result) => result.ok).length, 1);
  assert.equal(results.filter((result) => !result.ok && result.code === "SOLD_OUT").length, 49);
  assert.equal(db.prepare(`SELECT sold FROM ticket_tiers WHERE id=?`).get("tier-last").sold, 1);

  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});
