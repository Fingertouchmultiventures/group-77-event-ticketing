import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("password reset is one-time, hashed, expiring, and does not reveal account existence", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-password-reset-"));
  const envKeys = ["DB_PATH", "APP_BASE_URL", "SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"];
  const previousEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  process.env.DB_PATH = path.join(tempDir, "reset.db");
  process.env.APP_BASE_URL = "http://localhost:3000";
  process.env.SMTP_HOST = "smtp.example.test";
  process.env.SMTP_PORT = "587";
  process.env.SMTP_SECURE = "false";
  process.env.SMTP_USER = "sender@example.test";
  process.env.SMTP_PASSWORD = "test-password";
  process.env.SMTP_FROM = "sender@example.test";

  const { initDb, db } = await import("../src/lib/db.js");
  const auth = await import("../src/service/authService.js");
  const passwordReset = await import("../src/service/passwordResetService.js");

  try {
    initDb();
    const account = auth.signup({
      name: "Reset User",
      email: "reset@example.test",
      password: "original-pass",
    });
    const now = 1_000_000;
    let sentEmail;
    const sendEmail = async (email, resetUrl) => {
      sentEmail = { email, resetUrl };
    };

    const result = await passwordReset.requestPasswordReset("RESET@example.test", { sendEmail, now });
    const unknownResult = await passwordReset.requestPasswordReset(
      "missing@example.test",
      { sendEmail, now },
    );
    assert.deepEqual(result, unknownResult);
    assert.equal(sentEmail.email, "reset@example.test");

    const resetUrl = new URL(sentEmail.resetUrl);
    assert.equal(resetUrl.origin, "http://localhost:3000");
    const token = resetUrl.searchParams.get("token");
    const tokenRow = db.prepare(`SELECT token_hash,expires_at FROM password_reset_tokens`).get();
    assert.notEqual(tokenRow.token_hash, token);
    assert.equal(tokenRow.expires_at, now + 60 * 60 * 1000);

    const changed = auth.changePassword(account.user.id, "original-pass", "signed-in-pass");
    assert.equal(changed.message, "Password updated.");
    assert.throws(() => auth.login({ email: account.user.email, password: "original-pass" }),
      (error) => error.code === "INVALID_CREDENTIALS");
    assert.equal(auth.login({ email: account.user.email, password: "signed-in-pass" }).user.id, account.user.id);
    assert.equal(db.prepare(`SELECT COUNT(*) AS count FROM password_reset_tokens`).get().count, 0);

    let nextResetUrl;
    await passwordReset.requestPasswordReset("reset@example.test", {
      sendEmail: async (_email, url) => { nextResetUrl = url; },
      now: now + 60_001,
    });
    const nextToken = new URL(nextResetUrl).searchParams.get("token");
    const resetResult = passwordReset.resetPassword(nextToken, "reset-pass-123", now + 60_002);
    assert.match(resetResult.message, /sign in/);
    assert.equal(auth.login({ email: account.user.email, password: "reset-pass-123" }).user.id, account.user.id);
    assert.throws(() => passwordReset.resetPassword(nextToken, "another-pass", now + 60_003),
      (error) => error.code === "INVALID_RESET_TOKEN");

    let expiringResetUrl;
    await passwordReset.requestPasswordReset("reset@example.test", {
      sendEmail: async (_email, url) => { expiringResetUrl = url; },
      now: now + 120_002,
    });
    const expiringToken = new URL(expiringResetUrl).searchParams.get("token");
    assert.throws(
      () => passwordReset.resetPassword(expiringToken, "expired-pass", now + 120_002 + 60 * 60 * 1000),
      (error) => error.code === "INVALID_RESET_TOKEN",
    );
  } finally {
    db.close();
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});
