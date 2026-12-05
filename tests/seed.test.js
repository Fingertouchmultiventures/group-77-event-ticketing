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
    VALUES (?,?,?,?,?,?,?)`).run("evt-aso-oke-fest", "organizer-77", "Legacy Festival Listing", "Old Market Venue", "Old City", "2026-12-04T10:00:00", "published");
  db.prepare(`INSERT INTO ticket_tiers (id,event_id,name,price_kobo,capacity,sold)
    VALUES (?,?,?,?,?,?)`).run("legacy-table-10", "evt-aso-oke-fest", "Table for 10", 8000000, 5, 1);
  db.prepare(`INSERT INTO bookings (id,ref,user_id,tier_id,qty,total_kobo,status,created_at,expires_at)
    VALUES (?,?,?,?,?,?,?,?,?)`).run("legacy-festival-booking", "G77-FEST-LEGACY", "user-legacy", "legacy-table-10", 1, 8000000, "paid", Date.now(), Date.now() + 600000);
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
    const oldEventStatus = seededDb.prepare(`SELECT status FROM events WHERE id=?`).get("evt-abuja-tech").status;
    const oldTierActive = seededDb.prepare(`SELECT is_active FROM ticket_tiers WHERE id=?`).get("legacy-regular-tier").is_active;
    const preservedBooking = seededDb.prepare(`SELECT tier_id FROM bookings WHERE id=?`).get("legacy-booking").tier_id;
    const asoOkeEvent = seededDb.prepare(`SELECT title,venue,city,organizer_name FROM events WHERE id=?`).get("evt-aso-oke-fest");
    const legacyTierActive = seededDb.prepare(`SELECT is_active FROM ticket_tiers WHERE id=?`).get("legacy-table-10").is_active;
    const eventBookingTier = seededDb.prepare(`SELECT tier_id FROM bookings WHERE id=?`).get("legacy-festival-booking").tier_id;
    const obsoleteEventStatus = seededDb.prepare(`SELECT status FROM events WHERE id=?`).get("evt-obsolete-market").status;
    const obsoleteTierActive = seededDb.prepare(`SELECT is_active FROM ticket_tiers WHERE id=?`).get("obsolete-market-tier").is_active;
    const dsaEventStatus = seededDb.prepare(`SELECT status FROM events WHERE id=?`).get("evt-dsa-2-cohort-checkpoints").status;
    seededDb.close();

    const expectedTierNames = eventsData.flatMap((event) => event.tierIds.map((tierId) => {
      const tier = ticketTiers.find((candidate) => candidate.id === tierId);
      return `${event.id}:${tier.name}`;
    })).sort();
    assert.equal(publishedEvents, 7);
    assert.equal(activeTiers, 49);
    assert.deepEqual(activeTierNames, expectedTierNames);
    assert.equal(oldEventStatus, "archived");
    assert.equal(oldTierActive, 0);
    assert.equal(preservedBooking, "legacy-regular-tier");
    assert.equal(asoOkeEvent.title, "Aso Oke Fest");
    assert.equal(asoOkeEvent.venue, "J. Randle Centre for Yorùbá Culture & History, Onikan, Lagos Island");
    assert.equal(asoOkeEvent.city, "Lagos");
    assert.equal(asoOkeEvent.organizer_name, "Ademola Kehinde Matthew");
    assert.equal(legacyTierActive, 0);
    assert.equal(eventBookingTier, "legacy-table-10");
    assert.equal(obsoleteEventStatus, "archived");
    assert.equal(obsoleteTierActive, 0);
    assert.equal(dsaEventStatus, "published");
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});

test("production seed does not create development organizer or staff accounts", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-production-seed-"));
  const dbPath = path.join(tempDir, "production.db");
  try {
    const result = spawnSync(process.execPath, ["scripts/seed.js"], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DB_PATH: dbPath,
        NODE_ENV: "production",
        TOKEN_SECRET: "production-test-token-secret",
        PASSWORD_PEPPER: "production-test-password-pepper",
      },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);

    const seededDb = new DatabaseSync(dbPath);
    const demoUsers = seededDb.prepare(
      `SELECT COUNT(*) AS count FROM users WHERE email IN ('organizer@g77.local','staff@g77.local')`,
    ).get().count;
    seededDb.close();
    assert.equal(demoUsers, 0);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});

test("production seed provisions configured organizer and staff accounts", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-production-accounts-"));
  const dbPath = path.join(tempDir, "production-accounts.db");
  try {
    const result = spawnSync(process.execPath, ["scripts/seed.js"], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DB_PATH: dbPath,
        NODE_ENV: "production",
        TOKEN_SECRET: "production-test-token-secret",
        PASSWORD_PEPPER: "production-test-password-pepper",
        ORGANIZER_EMAIL: "owner@example.test",
        ORGANIZER_PASSWORD: "OwnerPassword123",
        STAFF_EMAIL: "gate@example.test",
        STAFF_PASSWORD: "StaffPassword123",
      },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);

    const seededDb = new DatabaseSync(dbPath);
    const owner = seededDb.prepare(`SELECT id,role FROM users WHERE email=?`).get("owner@example.test");
    const staff = seededDb.prepare(`SELECT role FROM users WHERE email=?`).get("gate@example.test");
    const catalogOwner = seededDb.prepare(`SELECT value FROM catalog_settings WHERE key='owner_id'`).get();
    const demoUsers = seededDb.prepare(
      `SELECT COUNT(*) AS count FROM users WHERE email IN ('organizer@g77.local','staff@g77.local')`,
    ).get().count;
    seededDb.close();

    assert.equal(owner.role, "organizer");
    assert.equal(staff.role, "staff");
    assert.equal(catalogOwner.value, owner.id);
    assert.equal(demoUsers, 0);

    const rotateResult = spawnSync(process.execPath, ["scripts/seed.js"], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DB_PATH: dbPath,
        NODE_ENV: "production",
        TOKEN_SECRET: "production-test-token-secret",
        PASSWORD_PEPPER: "production-test-password-pepper",
        ORGANIZER_EMAIL: "owner@example.test",
        ORGANIZER_PASSWORD: "NewOwnerPassword123",
      },
      encoding: "utf8",
    });
    assert.equal(rotateResult.status, 0, rotateResult.stderr);

    const checkLoginScript = `
      process.env.DB_PATH = ${JSON.stringify(dbPath)};
      process.env.NODE_ENV = "production";
      process.env.TOKEN_SECRET = "production-test-token-secret";
      process.env.PASSWORD_PEPPER = "production-test-password-pepper";
      const { login } = await import("./src/service/authService.js");
      console.log(login({ email: "owner@example.test", password: "NewOwnerPassword123" }).user.role);
    `;
    const loginCheck = spawnSync(process.execPath, ["--input-type=module", "-e", checkLoginScript], {
      cwd: process.cwd(),
      encoding: "utf8",
    });
    assert.equal(loginCheck.status, 0, loginCheck.stderr);
    assert.equal(loginCheck.stdout.trim(), "organizer");
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});
