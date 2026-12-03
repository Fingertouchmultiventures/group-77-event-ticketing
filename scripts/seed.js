import { initDb, db } from "../src/lib/db.js";
import { eventsData } from "../data/events.js";
import { ticketTiers } from "../data/ticketTiers.js";
import { hashPassword } from "../src/lib/auth.js";

initDb();

const tiersById = new Map(ticketTiers.map((tier) => [tier.id, tier]));
const eventIds = new Set();
for (const event of eventsData) {
  if (eventIds.has(event.id)) throw new Error(`Duplicate event id in seed data: ${event.id}`);
  eventIds.add(event.id);
  for (const tierId of event.tierIds) {
    if (!tiersById.has(tierId)) {
      throw new Error(`Event ${event.id} references unknown ticket tier ${tierId}`);
    }
  }
}

const renamedEventIds = new Map([
  ["evt-abuja-tech", "evt-dsa-tech-masterclass"],
  ["evt-ibadan-book-art", "evt-ibadan-book-discovery"],
  ["evt-lagos-comedy", "evt-broda-shaggi-comedy"],
]);

const demoUsers = [
  { id: "organizer-77", name: "Demo Organizer", email: "organizer@g77.local", role: "organizer" },
  { id: "staff-77", name: "Demo Staff", email: "staff@g77.local", role: "staff" },
];

db.exec("BEGIN IMMEDIATE");
try {
  for (const [oldId, currentId] of renamedEventIds) {
    const oldEvent = db.prepare(`SELECT id FROM events WHERE id=?`).get(oldId);
    const currentEvent = db.prepare(`SELECT id FROM events WHERE id=?`).get(currentId);
    if (oldEvent && !currentEvent) {
      db.prepare(`UPDATE events SET id=? WHERE id=?`).run(currentId, oldId);
      db.prepare(`UPDATE ticket_tiers SET event_id=? WHERE event_id=?`).run(currentId, oldId);
    } else if (oldEvent) {
      db.prepare(`UPDATE events SET status='archived' WHERE id=?`).run(oldId);
      db.prepare(`UPDATE ticket_tiers SET is_active=0 WHERE event_id=?`).run(oldId);
    }
  }

  const currentEventIds = eventsData.map((event) => event.id);
  const currentEventPlaceholders = currentEventIds.map(() => "?").join(",");
  db.prepare(`UPDATE events SET status='archived'
    WHERE organizer_id='organizer-77' AND id LIKE 'evt-%'
      AND id NOT IN (${currentEventPlaceholders})`).run(...currentEventIds);
  db.prepare(`UPDATE ticket_tiers SET is_active=0
    WHERE event_id IN (
      SELECT id FROM events
      WHERE organizer_id='organizer-77' AND status='archived' AND id LIKE 'evt-%'
    )`).run();

  for (const event of eventsData) {
    db.prepare(`INSERT INTO events (id, organizer_id, title, description, venue, city, starts_at, status, image)
      VALUES (?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET organizer_id=excluded.organizer_id, title=excluded.title,
        description=excluded.description, venue=excluded.venue, city=excluded.city,
        starts_at=excluded.starts_at, status=excluded.status, image=excluded.image`).run(
        event.id, "organizer-77", event.title, event.category, event.venue, event.city,
        event.startsAt, "published", event.image,
      );

    const activeTierIds = [];
    for (const tierId of event.tierIds) {
      const tier = tiersById.get(tierId);
      const existingTier = db.prepare(`SELECT id FROM ticket_tiers WHERE event_id=? AND name=?`).get(event.id, tier.name);
      const dbTierId = existingTier?.id || `${event.id}:${tier.slug}`;
      const sold = event.id === "evt-lagos-gospel" && tier.slug === "regular" ? tier.capacity : 0;
      activeTierIds.push(dbTierId);
      db.prepare(`INSERT INTO ticket_tiers (id, event_id, name, price_kobo, capacity, sold, is_active)
        VALUES (?,?,?,?,?,?,1)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name, price_kobo=excluded.price_kobo,
          capacity=MAX(excluded.capacity, ticket_tiers.sold), is_active=1`).run(
          dbTierId, event.id, tier.name, tier.priceKobo, tier.capacity, sold,
        );
    }
    if (activeTierIds.length) {
      const placeholders = activeTierIds.map(() => "?").join(",");
      db.prepare(`UPDATE ticket_tiers SET is_active=0 WHERE event_id=? AND id NOT IN (${placeholders})`)
        .run(event.id, ...activeTierIds);
    } else {
      db.prepare(`UPDATE ticket_tiers SET is_active=0 WHERE event_id=?`).run(event.id);
    }
  }

  for (const user of demoUsers) {
    db.prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?,?,?,?,?)
      ON CONFLICT(email) DO UPDATE SET name=excluded.name, role=excluded.role`).run(
        user.id, user.name, user.email, hashPassword("Password123"), user.role,
    );
  }
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

const tierCount = db.prepare(`SELECT COUNT(*) AS count FROM ticket_tiers WHERE is_active=1`).get().count;
console.log(`Group 77 seed done: ${eventsData.length} events, ${tierCount} active event tiers.`);
