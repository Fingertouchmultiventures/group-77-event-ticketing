import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("staff can only scan tickets for events they are assigned to", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "g77-staff-"));
  process.env.DB_PATH = path.join(tempDir, "test.db");
  const [{ initDb, db }, qrLib, checkin, roles] = await Promise.all([
    import("../src/lib/db.js"),
    import("../src/lib/qr.js"),
    import("../src/service/checkinService.js"),
    import("../src/service/roleService.js"),
  ]);
  initDb();
  const addUser = (id, email, role) => db.prepare(`INSERT INTO users (id,name,email,password_hash,role) VALUES (?,?,?,?,?)`)
    .run(id, id, email, "unused", role);
  addUser("org-1", "org1@g77.test", "organizer");
  addUser("org-2", "org2@g77.test", "organizer");
  addUser("staff-1", "staff1@g77.test", "staff");
  addUser("user-1", "ada@g77.test", "attendee");
  db.prepare(`INSERT INTO events (id,organizer_id,title,starts_at,status) VALUES (?,?,?,?,?)`)
    .run("event-1", "org-1", "Event One", "2027-01-01T10:00:00", "published");
  db.prepare(`INSERT INTO ticket_tiers (id,event_id,name,price_kobo,capacity,sold) VALUES (?,?,?,?,?,?)`)
    .run("tier-1", "event-1", "Regular", 400000, 100, 1);
  db.prepare(`INSERT INTO bookings (id,ref,user_id,tier_id,qty,total_kobo,status,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run("booking-1", "G77-ASSIGN1", "user-1", "tier-1", 1, 400000, "paid", Date.now(), Date.now() + 600000);
  const qr = qrLib.makeQrPayload("G77-ASSIGN1", "event-1");

  assert.throws(() => checkin.scanQr(qr, "staff-1"), (error) => error.code === "FORBIDDEN");

  assert.throws(() => roles.assignStaffToEvent("org-2", { eventId: "event-1", staffEmail: "staff1@g77.test" }),
    (error) => error.code === "NOT_FOUND");
  assert.throws(() => roles.assignStaffToEvent("org-1", { eventId: "event-1", staffEmail: "ada@g77.test" }),
    (error) => error.code === "VALIDATION_ERROR");
  assert.throws(() => roles.assignStaffToEvent("org-1", { eventId: "event-1", staffEmail: "missing@g77.test" }),
    (error) => error.code === "NOT_FOUND");

  const assigned = roles.assignStaffToEvent("org-1", { eventId: "event-1", staffEmail: " Staff1@G77.test " });
  assert.equal(assigned.staff.id, "staff-1");
  roles.assignStaffToEvent("org-1", { eventId: "event-1", staffEmail: "staff1@g77.test" });
  assert.equal(roles.listStaffAssignments("org-1").assignments.length, 1);
  assert.equal(roles.listStaffAssignments("org-2").assignments.length, 0);

  assert.equal(checkin.scanQr(qr, "staff-1").ref, "G77-ASSIGN1");

  assert.equal(roles.removeStaffAssignment("org-1", "event-1", "staff-1").removed, 1);
  roles.assignStaffToEvent("org-1", { eventId: "event-1", staffEmail: "staff1@g77.test" });
  roles.assignRoleByEmail("staff1@g77.test", "attendee");
  assert.equal(roles.listStaffAssignments("org-1").assignments.length, 0);

  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});
