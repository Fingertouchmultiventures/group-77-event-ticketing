import { db } from "../lib/db.js";

export function listPublishedEvents({ search = "", city = "", maxPrice = null, sort = "soonest" } = {}) {
  let sql = `SELECT e.*, MIN(t.price_kobo) AS from_price,
    SUM((t.capacity - t.sold) * t.seats_per_unit) AS seats_left
    FROM events e JOIN ticket_tiers t ON t.event_id = e.id
    WHERE e.status = 'published' AND t.is_active = 1`;
  const params = [];
  if (search) {
    sql += ` AND (e.title LIKE ? OR e.venue LIKE ? OR e.city LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (city) {
    sql += ` AND LOWER(e.city) = LOWER(?)`;
    params.push(city);
  }
  sql += ` GROUP BY e.id`;
  if (maxPrice !== null) {
    sql += ` HAVING from_price <= ?`;
    params.push(maxPrice);
  }
  if (sort === "lowest") sql += ` ORDER BY from_price ASC`;
  else if (sort === "most") sql += ` ORDER BY seats_left DESC`;
  else sql += ` ORDER BY e.starts_at ASC`;
  return db.prepare(sql).all(...params);
}

export function getEventById(id) {
  const event = db.prepare(`SELECT * FROM events WHERE id = ?`).get(id);
  if (!event) return null;
  event.tiers = db.prepare(`SELECT * FROM ticket_tiers WHERE event_id = ? AND is_active = 1 ORDER BY price_kobo`).all(id);
  return event;
}

export function createEvent(data) {
  db.prepare(`INSERT INTO events
    (id, organizer_id, organizer_name, title, description, category, venue, city, starts_at, ends_at, schedule, status, image)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    data.id, data.organizerId, data.organizerName || null, data.title, data.description || null,
    data.category || null, data.venue, data.city, data.startsAt, data.endsAt || null,
    data.schedule || null, "draft", data.image || "",
  );
  return data.id;
}

export function publishEvent(id, organizerId) {
  return db.prepare(`UPDATE events SET status='published' WHERE id=? AND organizer_id=?`).run(id, organizerId).changes > 0;
}
