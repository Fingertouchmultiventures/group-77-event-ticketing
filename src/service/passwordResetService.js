import { createHash, randomBytes } from "node:crypto";
import { Errors } from "../domain/errors.js";
import { db } from "../lib/db.js";
import { getPasswordResetEmailConfig, sendPasswordResetEmail } from "../lib/email.js";
import { hashPassword } from "../lib/auth.js";

const RESET_TTL_MS = 60 * 60 * 1000;
const REQUEST_COOLDOWN_MS = 60 * 1000;
const ACCEPTED_MESSAGE = "If an account exists for that email, a password reset link will be sent.";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordReset(email, { sendEmail = sendPasswordResetEmail, now = Date.now() } = {}) {
  const emailConfig = getPasswordResetEmailConfig();
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw Errors.validation("Enter a valid email address.");
  }

  const user = db.prepare(`SELECT id,email FROM users WHERE email=?`).get(cleanEmail);
  if (!user) return { message: ACCEPTED_MESSAGE };

  const recentRequest = db.prepare(
    `SELECT created_at FROM password_reset_tokens WHERE user_id=? ORDER BY created_at DESC LIMIT 1`,
  ).get(user.id);
  if (recentRequest && now - recentRequest.created_at < REQUEST_COOLDOWN_MS) {
    return { message: ACCEPTED_MESSAGE };
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const resetUrl = new URL("/pages/reset-password.html", emailConfig.appBaseUrl);
  resetUrl.searchParams.set("token", token);
  db.prepare(`INSERT INTO password_reset_tokens (token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)`)
    .run(tokenHash, user.id, now + RESET_TTL_MS, now);

  try {
    await sendEmail(user.email, resetUrl.toString());
  } catch (error) {
    db.prepare(`DELETE FROM password_reset_tokens WHERE token_hash=?`).run(tokenHash);
    throw error;
  }

  db.prepare(`DELETE FROM password_reset_tokens WHERE user_id=? AND token_hash<>?`).run(user.id, tokenHash);
  return { message: ACCEPTED_MESSAGE };
}

export function resetPassword(token, newPassword, now = Date.now()) {
  if (!token || typeof newPassword !== "string" || newPassword.length < 8) {
    throw Errors.validation("A reset token and a password of at least eight characters are required.");
  }

  const tokenHash = hashToken(token);
  db.exec("BEGIN IMMEDIATE");
  try {
    const reset = db.prepare(`SELECT user_id FROM password_reset_tokens WHERE token_hash=? AND expires_at>?`)
      .get(tokenHash, now);
    if (!reset) throw Errors.invalidResetToken();

    db.prepare(`UPDATE users SET password_hash=? WHERE id=?`).run(hashPassword(newPassword), reset.user_id);
    db.prepare(`DELETE FROM password_reset_tokens WHERE user_id=?`).run(reset.user_id);
    db.exec("COMMIT");
    return { message: "Password reset successfully. You can now sign in." };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
