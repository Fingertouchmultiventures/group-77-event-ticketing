import { getAuthUser } from "../lib/auth.js";
import { joinWaitlist, expireOffers, acceptOffer } from "../service/waitlistService.js";
import { scanQr } from "../service/checkinService.js";
import {
  assignRoleByEmail, assignStaffToEvent, createUserByOrganizer, deleteUserById,
  listStaffAssignments, listUsers, removeStaffAssignment,
} from "../service/roleService.js";
import { db } from "../lib/db.js";

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

export function handleMisc(req, res, url, body) {
  const user = getAuthUser(req);
  if (!user) return send(res, 401, { error: "UNAUTHORIZED", message: "Please sign in first." });
  try {
    if (req.method === "POST" && url.pathname === "/api/waitlist") {
      return send(res, 201, joinWaitlist(user.userId, body.tierId));
    }
    if (req.method === "POST" && /^\/api\/waitlist\/[^/]+\/accept$/.test(url.pathname)) {
      const entryId = url.pathname.split("/")[3];
      return send(res, 200, acceptOffer(user.userId, entryId));
    }
    if (req.method === "POST" && url.pathname === "/api/checkin/scan") {
      if (user.role !== "staff") {
        return send(res, 403, { error: "FORBIDDEN", message: "Staff only." });
      }
      return send(res, 200, scanQr(body.qr, user.userId));
    }
    if (req.method === "GET" && url.pathname === "/api/organizer/bookings") {
      if (user.role !== "organizer") {
        return send(res, 403, { error: "FORBIDDEN", message: "Organizer only." });
      }
      const rows = db.prepare(`SELECT b.*, e.title, t.name AS tier_name
        FROM bookings b JOIN ticket_tiers t ON t.id=b.tier_id
        JOIN events e ON e.id=t.event_id WHERE e.organizer_id=? ORDER BY b.created_at DESC`)
        .all(user.userId);
      return send(res, 200, rows);
    }
    if (req.method === "GET" && url.pathname === "/api/organizer/users") {
      if (user.role !== "organizer") {
        return send(res, 403, { error: "FORBIDDEN", message: "Organizer only." });
      }
      return send(res, 200, listUsers());
    }
    if (req.method === "POST" && url.pathname === "/api/organizer/users") {
      if (user.role !== "organizer") {
        return send(res, 403, { error: "FORBIDDEN", message: "Organizer only." });
      }
      return send(res, 201, createUserByOrganizer(body));
    }
    if (req.method === "DELETE" && /^\/api\/organizer\/users\/[^/]+$/.test(url.pathname)) {
      if (user.role !== "organizer") {
        return send(res, 403, { error: "FORBIDDEN", message: "Organizer only." });
      }
      const targetUserId = decodeURIComponent(url.pathname.split("/")[4]);
      return send(res, 200, deleteUserById(targetUserId, user.userId));
    }
    if (url.pathname.startsWith("/api/organizer/staff-assignments")) {
      if (user.role !== "organizer") {
        return send(res, 403, { error: "FORBIDDEN", message: "Organizer only." });
      }
      if (req.method === "GET" && url.pathname === "/api/organizer/staff-assignments") {
        return send(res, 200, listStaffAssignments(user.userId));
      }
      if (req.method === "POST" && url.pathname === "/api/organizer/staff-assignments") {
        return send(res, 201, assignStaffToEvent(user.userId, body));
      }
      if (req.method === "DELETE" && /^\/api\/organizer\/staff-assignments\/[^/]+\/[^/]+$/.test(url.pathname)) {
        const [, , , , eventId, staffId] = url.pathname.split("/").map(decodeURIComponent);
        return send(res, 200, removeStaffAssignment(user.userId, eventId, staffId));
      }
    }
    if (req.method === "POST" && url.pathname === "/api/organizer/roles") {
      if (user.role !== "organizer") {
        return send(res, 403, { error: "FORBIDDEN", message: "Organizer only." });
      }
      return send(res, 200, assignRoleByEmail(body.email, body.role));
    }
    expireOffers();
  } catch (error) {
    const status = {
      SOLD_OUT: 409, NOT_FOUND: 404, FORBIDDEN: 403, VALIDATION_ERROR: 400,
      ALREADY_CHECKED_IN: 409, ALREADY_IN_WAITLIST: 409, BAD_SIGNATURE: 400,
      NOT_SOLD_OUT: 409, OFFER_EXPIRED: 410, EXPIRED: 410,
    }[error.code] || 500;
    return send(res, status, { error: error.code || "SERVER_ERROR", message: error.message });
  }
  return send(res, 404, { error: "NOT_FOUND", message: "Route not found." });
}
