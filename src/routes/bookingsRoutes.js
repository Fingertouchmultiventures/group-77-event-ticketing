import { getAuthUser } from "../lib/auth.js";
import * as bookingService from "../service/bookingService.js";
import { db } from "../lib/db.js";
import { getMyBookings } from "../repository/bookingsRepo.js";
import { qrForBooking } from "../service/checkinService.js";

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function mapError(res, error) {
  const status = {
    SOLD_OUT: 409, NOT_FOUND: 404, UNAUTHORIZED: 401, FORBIDDEN: 403,
    VALIDATION_ERROR: 400, EXPIRED: 410, PAYMENT_FAILED: 402,
  }[error.code] || 500;
  send(res, status, { error: error.code || "SERVER_ERROR", message: error.message });
}

export function handleBookings(req, res, url, body) {
  const user = getAuthUser(req);
  if (!user) return send(res, 401, { error: "UNAUTHORIZED", message: "Please sign in first." });
  try {
    if (req.method === "POST" && url.pathname === "/api/bookings") {
      return send(res, 201, bookingService.createBooking(user.userId, body.tierId, Number(body.qty)));
    }
    if (req.method === "POST" && url.pathname.endsWith("/pay")) {
      const id = url.pathname.split("/")[3];
      return send(res, 200, bookingService.payBooking(id, user.userId));
    }
    if (req.method === "POST" && url.pathname.endsWith("/cancel")) {
      const id = url.pathname.split("/")[3];
      const row = db.prepare(`SELECT e.starts_at FROM bookings b JOIN ticket_tiers t ON t.id=b.tier_id JOIN events e ON e.id=t.event_id WHERE b.id=?`).get(id);
      const days = row ? Math.ceil((new Date(row.starts_at) - Date.now()) / 86400000) : 0;
      return send(res, 200, bookingService.cancelBooking(id, user.userId, days));
    }
    if (req.method === "GET" && url.pathname === "/api/my/tickets") {
      const tickets = getMyBookings(user.userId).map((ticket) => ({
        ...ticket,
        qr: ticket.status === "paid" ? qrForBooking(ticket) : null,
      }));
      return send(res, 200, tickets);
    }
  } catch (error) {
    return mapError(res, error);
  }
  return send(res, 404, { error: "NOT_FOUND", message: "Route not found." });
}
