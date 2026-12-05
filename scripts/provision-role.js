import { initDb, db } from "../src/lib/db.js";
import { ALLOWED_ROLES, assignRoleByEmail } from "../src/service/roleService.js";

const [email, role, ...extraArgs] = process.argv.slice(2);

if (!email || !ALLOWED_ROLES.has(role) || extraArgs.length > 0) {
  throw new Error("Usage: npm run provision-role -- <email> <attendee|organizer|staff>");
}

initDb();
try {
  const { user } = assignRoleByEmail(email, role);
  console.log(`Updated ${user.email} to role ${user.role}.`);
} finally {
  db.close();
}
