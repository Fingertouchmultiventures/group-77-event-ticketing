import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("privileged signup needs the access code; attendee signup is open", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-auth-"));
  process.env.DB_PATH = path.join(tempDir, "test.db");
  const [{ initDb, db }, auth] = await Promise.all([
    import("../src/lib/db.js"),
    import("../src/service/authService.js"),
  ]);
  initDb();

  process.env.STAFF_SIGNUP_CODE = "staff-secret";
  process.env.ORGANIZER_SIGNUP_CODE = "org-secret";
  const base = { name: "Pro", password: "password123" };
  assert.throws(() => auth.signup({ ...base, email: "s@example.com", role: "staff" }),
    (error) => error.code === "VALIDATION_ERROR");
  assert.throws(() => auth.signup({ ...base, email: "s@example.com", role: "staff", accessCode: "wrong" }),
    (error) => error.code === "VALIDATION_ERROR");
  assert.throws(() => auth.signup({ ...base, email: "s@example.com", role: "admin", accessCode: "x" }),
    (error) => error.code === "VALIDATION_ERROR");
  assert.equal(auth.signup({ ...base, email: "s@example.com", role: "staff", accessCode: "staff-secret" }).user.role, "staff");
  assert.equal(auth.login({ email: "s@example.com", password: "password123" }).user.role, "staff");
  assert.equal(auth.signup({ ...base, email: "o@example.com", role: "organizer", accessCode: "org-secret" }).user.role, "organizer");

  const signup = auth.signup({
    name: "Attendee",
    email: "Attendee@Example.com",
    password: "password123",
  });
  assert.equal(signup.user.role, "attendee");
  assert.equal(db.prepare(`SELECT role FROM users WHERE email=?`).get("attendee@example.com").role, "attendee");

  assert.throws(() => auth.signup({
    name: "Duplicate",
    email: " attendee@example.com ",
    password: "password123",
  }), (error) => error.code === "VALIDATION_ERROR");

  const login = auth.login({ email: "attendee@example.com", password: "password123" });
  assert.equal(login.user.role, "attendee");
  assert.throws(() => auth.changePassword(login.user.id, "incorrect", "newpassword"),
    (error) => error.code === "VALIDATION_ERROR");
  auth.changePassword(login.user.id, "password123", "newpassword");
  assert.equal(auth.login({ email: "attendee@example.com", password: "newpassword" }).user.id, login.user.id);
  assert.throws(() => auth.login({ email: "missing@example.com", password: "password123" }),
    (error) => error.code === "INVALID_CREDENTIALS");

  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});
