import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

test("operator role provisioning updates only an existing account", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-role-provision-"));
  const dbPath = path.join(tempDir, "roles.db");
  const previousDbPath = process.env.DB_PATH;
  process.env.DB_PATH = dbPath;
  const { initDb, db } = await import("../src/lib/db.js");

  try {
    initDb();
    db.close();
    const seedResult = spawnSync(process.execPath, ["scripts/seed.js"], {
      cwd: process.cwd(),
      env: { ...process.env, DB_PATH: dbPath },
      encoding: "utf8",
    });
    assert.equal(seedResult.status, 0, seedResult.stderr);
    const seededDb = new DatabaseSync(dbPath);
    seededDb.prepare(`INSERT INTO users (id,name,email,password_hash,role)
      VALUES ('attendee-1','Demo Attendee','attendee@example.test','unused','attendee')`).run();
    seededDb.close();

    const result = spawnSync(process.execPath, [
      "scripts/provision-role.js",
      "attendee@example.test",
      "organizer",
    ], {
      cwd: process.cwd(),
      env: { ...process.env, DB_PATH: dbPath },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);

    const addSecondOrganizerDb = new DatabaseSync(dbPath);
    addSecondOrganizerDb.prepare(`INSERT INTO users (id,name,email,password_hash,role)
      VALUES ('attendee-2','Second Attendee','second@example.test','unused','attendee')`).run();
    addSecondOrganizerDb.close();
    const secondPromotion = spawnSync(process.execPath, [
      "scripts/provision-role.js",
      "second@example.test",
      "organizer",
    ], {
      cwd: process.cwd(),
      env: { ...process.env, DB_PATH: dbPath },
      encoding: "utf8",
    });
    assert.equal(secondPromotion.status, 0, secondPromotion.stderr);

    const checkDb = new DatabaseSync(dbPath);
    const role = checkDb.prepare(`SELECT role FROM users WHERE email=?`).get("attendee@example.test").role;
    const secondRole = checkDb.prepare(`SELECT role FROM users WHERE email=?`).get("second@example.test").role;
    const ownerId = checkDb.prepare(`SELECT organizer_id FROM events WHERE id=?`)
      .get("evt-dsa-2-cohort-checkpoints").organizer_id;
    checkDb.close();
    assert.equal(role, "organizer");
    assert.equal(secondRole, "organizer");
    assert.equal(ownerId, "attendee-1");

    const ownerDemotion = spawnSync(process.execPath, [
      "scripts/provision-role.js",
      "attendee@example.test",
      "attendee",
    ], {
      cwd: process.cwd(),
      env: { ...process.env, DB_PATH: dbPath },
      encoding: "utf8",
    });
    assert.notEqual(ownerDemotion.status, 0);
    assert.match(ownerDemotion.stderr, /Cannot change the catalog owner's role/);

    const afterDemotionAttempt = new DatabaseSync(dbPath);
    const unchangedOwnerRole = afterDemotionAttempt.prepare(`SELECT role FROM users WHERE email=?`)
      .get("attendee@example.test").role;
    const unchangedCatalogOwner = afterDemotionAttempt.prepare(`SELECT value FROM catalog_settings WHERE key='owner_id'`)
      .get().value;
    afterDemotionAttempt.close();
    assert.equal(unchangedOwnerRole, "organizer");
    assert.equal(unchangedCatalogOwner, "attendee-1");

    const reseedResult = spawnSync(process.execPath, ["scripts/seed.js"], {
      cwd: process.cwd(),
      env: { ...process.env, DB_PATH: dbPath },
      encoding: "utf8",
    });
    assert.equal(reseedResult.status, 0, reseedResult.stderr);
    const reseededDb = new DatabaseSync(dbPath);
    const preservedOwnerId = reseededDb.prepare(`SELECT organizer_id FROM events WHERE id=?`)
      .get("evt-dsa-2-cohort-checkpoints").organizer_id;
    reseededDb.close();
    assert.equal(preservedOwnerId, "attendee-1");
  } finally {
    if (previousDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = previousDbPath;
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});
