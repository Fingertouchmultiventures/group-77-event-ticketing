import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

test("seed is repeatable and preserves bookings during event renames", async () => {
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
    assert.equal(seededDb.prepare(`SELECT COUNT(*) AS count FROM events WHERE status='published'`).get().count, 6);
    assert.equal(seededDb.prepare(`SELECT COUNT(*) AS count FROM ticket_tiers WHERE is_active=1`).get().count, 22);
    assert.equal(seededDb.prepare(`SELECT event_id FROM ticket_tiers WHERE id=?`).get("legacy-regular-tier").event_id, "evt-dsa-tech-masterclass");
    assert.equal(seededDb.prepare(`SELECT tier_id FROM bookings WHERE id=?`).get("legacy-booking").tier_id, "legacy-regular-tier");
    seededDb.close();
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
