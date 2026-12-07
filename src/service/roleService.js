import { DomainError, Errors } from "../domain/errors.js";
import { newId } from "../domain/ids.js";
import { hashPassword } from "../lib/auth.js";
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
    if (role !== "staff") {
      db.prepare(`DELETE FROM staff_assignments WHERE staff_id=?`).run(user.id);
    }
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
 * Creates a user account with an explicit role on behalf of an organizer.
 */
export function createUserByOrganizer({ name, email, password, role }) {
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!cleanName || !cleanEmail || !password) {
    throw Errors.validation("Name, email and password are required.");
  }
  if (!cleanEmail.includes("@")) {
    throw Errors.validation("Email is not valid.");
  }
  if (typeof password !== "string" || password.length < 8) {
    throw Errors.validation("Password must be at least 8 characters.");
  }
  if (!ALLOWED_ROLES.has(role)) {
    throw Errors.validation("Role must be attendee, organizer, or staff.");
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    if (db.prepare(`SELECT id FROM users WHERE email=?`).get(cleanEmail)) {
      throw Errors.validation("This email is already in use.");
    }
    const id = newId();
    db.prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?,?,?,?,?)`)
      .run(id, cleanName, cleanEmail, hashPassword(password), role);
    if (role === "organizer") {
      claimCatalogOwnershipIfUnset(id);
    }
    db.exec("COMMIT");
    return { user: { id, name: cleanName, email: cleanEmail, role } };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

/**
 * Deletes a non-owner user account and releases any reserved or paid seats they held.
 */
export function deleteUserById(targetUserId, actingUserId) {
  if (!targetUserId) {
    throw Errors.validation("User ID is required.");
  }
  if (targetUserId === actingUserId) {
    throw Errors.validation("You cannot delete your own active organizer account.");
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    const target = db.prepare(`SELECT id, email FROM users WHERE id=?`).get(targetUserId);
    if (!target) {
      throw Errors.notFound("Account");
    }
    const owner = db.prepare(`SELECT value FROM catalog_settings WHERE key='owner_id'`).get();
    if (owner?.value === targetUserId) {
      throw Errors.validation("Cannot delete the catalog owner account.");
    }
    const ownsEvent = db.prepare(`SELECT 1 FROM events WHERE organizer_id=? LIMIT 1`).get(targetUserId);
    if (ownsEvent) {
      throw Errors.validation("Cannot delete an organizer who owns events.");
    }

    const activeBookings = db.prepare(
      `SELECT tier_id, qty FROM bookings WHERE user_id=? AND status IN ('pending','paid')`,
    ).all(targetUserId);
    for (const booking of activeBookings) {
      db.prepare(`UPDATE ticket_tiers SET sold = MAX(0, sold - ?) WHERE id=?`).run(booking.qty, booking.tier_id);
    }

    db.prepare(`DELETE FROM password_reset_tokens WHERE user_id=?`).run(targetUserId);
    db.prepare(`DELETE FROM staff_assignments WHERE staff_id=?`).run(targetUserId);
    db.prepare(`DELETE FROM waitlist WHERE user_id=?`).run(targetUserId);
    db.prepare(`DELETE FROM checkins WHERE booking_id IN (SELECT id FROM bookings WHERE user_id=?) OR staff_id=?`)
      .run(targetUserId, targetUserId);
    db.prepare(`DELETE FROM payments WHERE booking_id IN (SELECT id FROM bookings WHERE user_id=?)`).run(targetUserId);
    db.prepare(`DELETE FROM bookings WHERE user_id=?`).run(targetUserId);
    db.prepare(`DELETE FROM users WHERE id=?`).run(targetUserId);

    db.exec("COMMIT");
    return { deletedId: target.id, email: target.email };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

/**
 * Lists user accounts and booking counts without exposing password hashes.
 */
export function listUsers() {
  return db.prepare(`SELECT u.id, u.name, u.email, u.role, COUNT(b.id) AS booking_count
    FROM users u
    LEFT JOIN bookings b ON b.user_id = u.id
    GROUP BY u.id
    ORDER BY CASE u.role WHEN 'organizer' THEN 0 WHEN 'staff' THEN 1 ELSE 2 END, u.email ASC`).all();
}

/**
 * Lists the organizer's events, all staff accounts, and the current staff-to-event assignments.
 */
export function listStaffAssignments(organizerId) {
  const events = db.prepare(`SELECT id, title FROM events
    WHERE organizer_id=? AND status != 'archived' ORDER BY starts_at, title`).all(organizerId);
  const staff = db.prepare(`SELECT id, name, email FROM users WHERE role='staff' ORDER BY email`).all();
  const assignments = db.prepare(`SELECT a.event_id, a.staff_id, e.title AS event_title,
      u.name AS staff_name, u.email AS staff_email
    FROM staff_assignments a
    JOIN events e ON e.id = a.event_id
    JOIN users u ON u.id = a.staff_id
    WHERE e.organizer_id=? ORDER BY e.starts_at, u.email`).all(organizerId);
  return { events, staff, assignments };
}

/**
 * Lets staff scan tickets for one of the organizer's own events.
 */
export function assignStaffToEvent(organizerId, { eventId, staffEmail } = {}) {
  const cleanEmail = typeof staffEmail === "string" ? staffEmail.trim().toLowerCase() : "";
  if (!eventId || !cleanEmail) {
    throw Errors.validation("An event and a staff email are required.");
  }
  const event = db.prepare(`SELECT id, title FROM events WHERE id=? AND organizer_id=?`).get(eventId, organizerId);
  if (!event) throw Errors.notFound("Event");
  const staff = db.prepare(`SELECT id, name, email, role FROM users WHERE email=?`).get(cleanEmail);
  if (!staff) throw new DomainError("NOT_FOUND", `No account found for ${cleanEmail}.`);
  if (staff.role !== "staff") throw Errors.validation("That account does not have the staff role.");
  db.prepare(`INSERT OR IGNORE INTO staff_assignments (event_id, staff_id) VALUES (?,?)`).run(event.id, staff.id);
  return { eventId: event.id, eventTitle: event.title, staff: { id: staff.id, name: staff.name, email: staff.email } };
}

/**
 * Removes a staff member from one of the organizer's own events.
 */
export function removeStaffAssignment(organizerId, eventId, staffId) {
  const event = db.prepare(`SELECT id FROM events WHERE id=? AND organizer_id=?`).get(eventId, organizerId);
  if (!event) throw Errors.notFound("Event");
  const result = db.prepare(`DELETE FROM staff_assignments WHERE event_id=? AND staff_id=?`).run(eventId, staffId);
  return { removed: Number(result.changes) };
}
