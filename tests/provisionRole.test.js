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
    db.prepare(`INSERT INTO users (id,name,email,password_hash,role)
      VALUES ('attendee-1','Demo Attendee','attendee@example.test','unused','attendee')`).run();
    db.close();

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

    const checkDb = new DatabaseSync(dbPath);
    const role = checkDb.prepare(`SELECT role FROM users WHERE email=?`).get("attendee@example.test").role;
    checkDb.close();
    assert.equal(role, "organizer");
  } finally {
    if (previousDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = previousDbPath;
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});
