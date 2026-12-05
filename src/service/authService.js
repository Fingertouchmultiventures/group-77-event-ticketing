import { Errors } from "../domain/errors.js";
import { newId } from "../domain/ids.js";
import { hashPassword, checkPassword, makeToken } from "../lib/auth.js";
import { db } from "../lib/db.js";


export function signup({ name, email, password }) {
  if (!name || !email || !password) throw Errors.validation("Name, email and password are required.");
  if (password.length < 8) throw Errors.validation("Password must be at least 8 characters.");
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail.includes("@")) throw Errors.validation("Email is not valid.");
  if (db.prepare(`SELECT id FROM users WHERE email = ?`).get(cleanEmail)) {
    throw Errors.validation("This email is already in use.");
  }
  const id = newId();
  const role = "attendee";
  db.prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?,?,?,?,?)`)
    .run(id, name.trim(), cleanEmail, hashPassword(password), role);
  const user = { id, name: name.trim(), email: cleanEmail, role };
  return { user, token: makeToken(user) };
}

export function login({ email, password }) {
  if (!email || !password) throw Errors.validation("Email and password are required.");
  const stored = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email.trim().toLowerCase());
  if (!stored || !checkPassword(password, stored.password_hash)) throw Errors.invalidCredentials();
  const user = { id: stored.id, name: stored.name, email: stored.email, role: stored.role };
  return { user, token: makeToken(user) };
}

export function changePassword(userId, currentPassword, newPassword) {
  if (!currentPassword || !newPassword) {
    throw Errors.validation("Current password and new password are required.");
  }
  if (newPassword.length < 8) {
    throw Errors.validation("Password must be at least eight characters.");
  }
  const user = db.prepare(`SELECT password_hash FROM users WHERE id=?`).get(userId);
  if (!user || !checkPassword(currentPassword, user.password_hash)) {
    throw Errors.validation("Current password is incorrect.");
  }
  db.prepare(`UPDATE users SET password_hash=? WHERE id=?`).run(hashPassword(newPassword), userId);
  db.prepare(`DELETE FROM password_reset_tokens WHERE user_id=?`).run(userId);
  return { message: "Password updated." };
}

export function getSession(userId) {
  const stored = db.prepare(`SELECT id, name, email, role FROM users WHERE id=?`).get(userId);
  if (!stored) throw Errors.unauthorized();
  const user = { id: stored.id, name: stored.name, email: stored.email, role: stored.role };
  return { user, token: makeToken(user) };
}
