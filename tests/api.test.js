import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

async function waitForHealth(baseUrl) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Test server did not start.");
}

test("API guards routes and serves event images", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-api-"));
  const dbPath = path.join(tempDir, "test.db");
  const port = 31000 + Math.floor(Math.random() * 1000);
  const baseUrl = `http://127.0.0.1:${port}`;
  let startupOutput = "";
  let childExit = null;
  const childEnv = { ...process.env };
  delete childEnv.NODE_TEST_CONTEXT;
  delete childEnv.NODE_TEST_WORKER_ID;
  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: process.cwd(),
    env: {
      ...childEnv,
      DB_PATH: dbPath,
      PORT: String(port),
      ORGANIZER_EMAIL: "boss@g77.test",
      ORGANIZER_PASSWORD: "OrganizerPass123",
      APP_BASE_URL: "",
      SMTP_HOST: "",
      SMTP_PORT: "",
      SMTP_SECURE: "",
      SMTP_USER: "",
      SMTP_PASSWORD: "",
      SMTP_FROM: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => { startupOutput += chunk; });
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => { startupOutput += chunk; });
  child.on("exit", (code, signal) => { childExit = `exit ${code}, signal ${signal}`; });

  try {
    try {
      await waitForHealth(baseUrl);
    } catch (error) {
      throw new Error(`${error.message}${childExit ? ` (${childExit})` : ""}${startupOutput ? `\n${startupOutput}` : ""}`, { cause: error });
    }

    const eventsResponse = await fetch(`${baseUrl}/api/events`);
    const events = await eventsResponse.json();
    assert.equal(eventsResponse.status, 200);
    assert.equal(events.length, 7);
    assert.ok(events.some((event) => event.id === "evt-dsa-2-cohort-checkpoints"));

    for (const imagePath of [
      "/images/aso-oke-fest.png",
      "/images/water-stage-play.png",
      "/images/magic-of-christmas.png",
      "/images/music-rave-dele-omo-woli.png",
    ]) {
      const image = await fetch(`${baseUrl}${imagePath}`);
      assert.equal(image.status, 200);
      assert.equal(image.headers.get("content-type"), "image/png");
      assert.deepEqual(
        Buffer.from(await image.arrayBuffer()).subarray(0, 8),
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      );
    }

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
      body: JSON.stringify({ name: "Test", email: "test@g77.test", password: "password123" }),
    });
    assert.equal(signup.status, 201);
    const account = await signup.json();
    assert.equal(account.user.role, "attendee");

    const forgedStaff = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Forger", email: "forger@g77.test", password: "password123", role: "staff", accessCode: "nope" }),
    });
    assert.equal(forgedStaff.status, 400);

    const missingAsset = await fetch(`${baseUrl}/js/does-not-exist.js`);
    assert.equal(missingAsset.status, 404);
    const staticPage = await fetch(`${baseUrl}/pages/auth.html`);
    assert.equal(staticPage.headers.get("cache-control"), "no-cache");
    const loginAlias = await fetch(`${baseUrl}/login.html`, { redirect: "manual" });
    assert.equal(loginAlias.status, 302);

    const passwordChangeUnauthorized = await fetch(`${baseUrl}/api/auth/password-change`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: "password123", newPassword: "password456" }),
    });
    assert.equal(passwordChangeUnauthorized.status, 401);

    const passwordChange = await fetch(`${baseUrl}/api/auth/password-change`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${account.token}` },
      body: JSON.stringify({ currentPassword: "password123", newPassword: "password456" }),
    });
    assert.equal(passwordChange.status, 200);

    const loginWithNewPassword = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@g77.test", password: "password456" }),
    });
    assert.equal(loginWithNewPassword.status, 200);

    const invalidLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@g77.test", password: "wrong-password" }),
    });
    assert.equal(invalidLogin.status, 401);
    assert.equal((await invalidLogin.json()).message, "Invalid email or password.");

    const resetWithoutMailConfig = await fetch(`${baseUrl}/api/auth/password-reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@g77.test" }),
    });
    assert.equal(resetWithoutMailConfig.status, 503);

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

    const meUnauthorized = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(meUnauthorized.status, 401);

    const organizerLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "boss@g77.test", password: "OrganizerPass123" }),
    });
    assert.equal(organizerLogin.status, 200);
    const organizerSession = await organizerLogin.json();
    assert.equal(organizerSession.user.role, "organizer");

    const usersList = await fetch(`${baseUrl}/api/organizer/users`, {
      headers: { Authorization: `Bearer ${organizerSession.token}` },
    });
    assert.equal(usersList.status, 200);
    const listedUsers = await usersList.json();
    assert.ok(listedUsers.some((entry) => entry.email === "test@g77.test" && !("password_hash" in entry)));

    const promote = await fetch(`${baseUrl}/api/organizer/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${organizerSession.token}` },
      body: JSON.stringify({ email: "test@g77.test", role: "staff" }),
    });
    assert.equal(promote.status, 200);
    assert.equal((await promote.json()).user.role, "staff");

    const meRefreshed = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${account.token}` },
    });
    assert.equal(meRefreshed.status, 200);
    const refreshedSession = await meRefreshed.json();
    assert.equal(refreshedSession.user.role, "staff");

    const staffCheckin = await fetch(`${baseUrl}/api/checkin/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${refreshedSession.token}` },
      body: JSON.stringify({ qr: "invalid" }),
    });
    assert.equal(staffCheckin.status, 400);

    const createStaff = await fetch(`${baseUrl}/api/organizer/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${organizerSession.token}` },
      body: JSON.stringify({
        name: "Gate Staff",
        email: "gate2@g77.test",
        password: "StaffPassword123",
        role: "staff",
      }),
    });
    assert.equal(createStaff.status, 201);
    const createdStaff = await createStaff.json();
    assert.equal(createdStaff.user.role, "staff");

    const deleteSelf = await fetch(`${baseUrl}/api/organizer/users/${encodeURIComponent(organizerSession.user.id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${organizerSession.token}` },
    });
    assert.equal(deleteSelf.status, 400);

    const deleteStaff = await fetch(`${baseUrl}/api/organizer/users/${encodeURIComponent(createdStaff.user.id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${organizerSession.token}` },
    });
    assert.equal(deleteStaff.status, 200);

    const deletedStaffLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "gate2@g77.test", password: "StaffPassword123" }),
    });
    assert.equal(deletedStaffLogin.status, 401);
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
