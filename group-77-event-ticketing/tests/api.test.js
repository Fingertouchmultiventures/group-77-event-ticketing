import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

async function waitForHealth(baseUrl) {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("Test server did not start.");
}

test("API rejects malformed JSON, unknown routes, privileged signup, and wrong roles", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-api-"));
  const dbPath = path.join(tempDir, "test.db");
  const port = 31000 + Math.floor(Math.random() * 1000);
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: process.cwd(),
    env: { ...process.env, DB_PATH: dbPath, PORT: String(port) },
    stdio: "ignore",
  });

  try {
    await waitForHealth(baseUrl);

    const malformed = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(malformed.status, 400);

    const unknown = await fetch(`${baseUrl}/api/not-a-route`);
    assert.equal(unknown.status, 404);

    const signup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test", email: "test@g77.test", password: "password123", role: "staff" }),
    });
    assert.equal(signup.status, 201);
    const account = await signup.json();
    assert.equal(account.user.role, "attendee");

    const organizer = await fetch(`${baseUrl}/api/organizer/bookings`, {
      headers: { Authorization: `Bearer ${account.token}` },
    });
    assert.equal(organizer.status, 403);

    const staff = await fetch(`${baseUrl}/api/checkin/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${account.token}` },
      body: JSON.stringify({ qr: "invalid" }),
    });
    assert.equal(staff.status, 403);
  } finally {
    if (child.exitCode === null) {
      await new Promise((resolve) => {
        child.once("exit", resolve);
        child.kill();
      });
    }
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
