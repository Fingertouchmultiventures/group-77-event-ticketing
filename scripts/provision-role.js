import { initDb, db } from "../src/lib/db.js";
import { eventsData } from "../data/events.js";

const [email, role, ...extraArgs] = process.argv.slice(2);
const allowedRoles = new Set(["attendee", "organizer", "staff"]);

if (!email || !allowedRoles.has(role) || extraArgs.length > 0) {
  throw new Error("Usage: npm run provision-role -- <email> <attendee|organizer|staff>");
}

initDb();
try {
  db.exec("BEGIN IMMEDIATE");
  try {
    const user = db.prepare(`SELECT id FROM users WHERE email=?`).get(email);
    if (!user) {
      throw new Error(`No account found for ${email}; the user must sign up first.`);
    }
    const owner = db.prepare(`SELECT value FROM catalog_settings WHERE key='owner_id'`).get();
    if (owner?.value === user.id && role !== "organizer") {
      throw new Error("Cannot change the catalog owner's role while they own seeded events.");
    }
    db.prepare(`UPDATE users SET role=? WHERE id=?`).run(role, user.id);
    if (role === "organizer" && !owner) {
      db.prepare(`INSERT INTO catalog_settings (key,value) VALUES ('owner_id',?)`).run(user.id);
      const eventIds = eventsData.map((event) => event.id);
      const placeholders = eventIds.map(() => "?").join(",");
      db.prepare(`UPDATE events SET organizer_id=?
        WHERE organizer_id='organizer-77' AND id IN (${placeholders})`).run(user.id, ...eventIds);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  console.log(`Updated ${email} to role ${role}.`);
} finally {
  db.close();
}
