import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("QR check-in rejects a duplicate scan", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-qr-"));
  process.env.DB_PATH = path.join(tempDir, "test.db");
  const [{ initDb, db }, { makeToken }, qrLib, checkin] = await Promise.all([
    import("../src/lib/db.js"),
    import("../src/lib/auth.js"),
    import("../src/lib/qr.js"),
    import("../src/service/checkinService.js"),
  ]);
  initDb();
  db.prepare(`INSERT INTO users (id,name,email,password_hash,role) VALUES (?,?,?,?,?)`)
    .run("user-1", "Ada", "ada@g77.test", "unused", "attendee");
  db.prepare(`INSERT INTO users (id,name,email,password_hash,role) VALUES (?,?,?,?,?)`)
    .run("staff-1", "Staff", "staff@g77.test", "unused", "staff");
  db.prepare(`INSERT INTO events (id,organizer_id,title,starts_at,status) VALUES (?,?,?,?,?)`)
    .run("event-1", "organizer-1", "Test Event", "2027-01-01T10:00:00", "published");
  db.prepare(`INSERT INTO ticket_tiers (id,event_id,name,price_kobo,capacity,sold) VALUES (?,?,?,?,?,?)`)
    .run("tier-1", "event-1", "Regular", 400000, 100, 1);
  db.prepare(`INSERT INTO bookings (id,ref,user_id,tier_id,qty,total_kobo,status,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run("booking-1", "G77-TEST123", "user-1", "tier-1", 1, 400000, "paid", Date.now(), Date.now() + 600000);

  db.prepare(`INSERT INTO staff_assignments (event_id, staff_id) VALUES (?,?)`).run("event-1", "staff-1");
  db.prepare(`INSERT INTO staff_assignments (event_id, staff_id) VALUES (?,?)`).run("event-1", "staff-2");

  const qr = qrLib.makeQrPayload("G77-TEST123", "event-1");
  const scans = await Promise.all([
    Promise.resolve().then(() => checkin.scanQr(qr, "staff-1")),
    Promise.resolve().then(() => checkin.scanQr(qr, "staff-2")),
  ].map((scan) => scan.then(
    (result) => ({ ok: true, result }),
    (error) => ({ ok: false, error }),
  )));
  assert.equal(scans.filter((scan) => scan.ok).length, 1);
  assert.equal(scans.filter((scan) => !scan.ok && scan.error.code === "ALREADY_CHECKED_IN").length, 1);
  assert.equal(scans.find((scan) => scan.ok).result.ref, "G77-TEST123");
  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});
