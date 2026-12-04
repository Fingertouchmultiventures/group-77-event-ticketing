import { initDb, db } from "../src/lib/db.js";

const [email, role, ...extraArgs] = process.argv.slice(2);
const allowedRoles = new Set(["attendee", "organizer", "staff"]);

if (!email || !allowedRoles.has(role) || extraArgs.length > 0) {
  throw new Error("Usage: npm run provision-role -- <email> <attendee|organizer|staff>");
}

initDb();
try {
  const result = db.prepare(`UPDATE users SET role=? WHERE email=?`).run(role, email);
  if (result.changes !== 1) {
    throw new Error(`No account found for ${email}; the user must sign up first.`);
  }
  console.log(`Updated ${email} to role ${role}.`);
} finally {
  db.close();
}
