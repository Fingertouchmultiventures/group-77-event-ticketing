import { DomainError, Errors } from "../domain/errors.js";
import { db } from "../lib/db.js";
import { eventsData } from "../../data/events.js";

export const ALLOWED_ROLES = new Set(["attendee", "organizer", "staff"]);

/**
 * Assigns seeded catalog ownership to the given organizer if no owner has been claimed yet.
 * Must be called inside an active database transaction.
 */
export function claimCatalogOwnershipIfUnset(userId) {
  const owner = db.prepare(`SELECT value FROM catalog_settings WHERE key='owner_id'`).get();
  if (owner) return;

  db.prepare(`INSERT INTO catalog_settings (key,value) VALUES ('owner_id',?)`).run(userId);
  const eventIds = eventsData.map((event) => event.id);
  if (!eventIds.length) return;
  const placeholders = eventIds.map(() => "?").join(",");
  db.prepare(`UPDATE events SET organizer_id=?
    WHERE organizer_id='organizer-77' AND id IN (${placeholders})`).run(userId, ...eventIds);
}

/**
 * Updates the role of an existing user account and protects catalog ownership.
 */
export function assignRoleByEmail(email, role) {
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw Errors.validation("A valid account email is required.");
  }
  if (!ALLOWED_ROLES.has(role)) {
    throw Errors.validation("Role must be attendee, organizer, or staff.");
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    const user = db.prepare(`SELECT id, name, email, role FROM users WHERE email=?`).get(cleanEmail);
    if (!user) {
      throw new DomainError("NOT_FOUND", `No account found for ${cleanEmail}; the user must sign up first.`);
    }
    const owner = db.prepare(`SELECT value FROM catalog_settings WHERE key='owner_id'`).get();
    if (owner?.value === user.id && role !== "organizer") {
      throw Errors.validation("Cannot change the catalog owner's role while they own seeded events.");
    }
    db.prepare(`UPDATE users SET role=? WHERE id=?`).run(role, user.id);
    if (role === "organizer") {
      claimCatalogOwnershipIfUnset(user.id);
    }
    db.exec("COMMIT");
    return { user: { id: user.id, name: user.name, email: user.email, role } };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

/**
 * Lists user accounts without exposing password hashes.
 */
export function listUsers() {
  return db.prepare(`SELECT id, name, email, role FROM users
    ORDER BY CASE role WHEN 'organizer' THEN 0 WHEN 'staff' THEN 1 ELSE 2 END, email ASC`).all();
}
