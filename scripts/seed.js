import { initDb, db } from "../src/lib/db.js";
import { eventsData } from "../data/events.js";
import { ticketTiers } from "../data/ticketTiers.js";
import { newId } from "../src/domain/ids.js";

initDb();
db.exec(`DELETE FROM waitlist; DELETE FROM checkins; DELETE FROM payments; DELETE FROM bookings; DELETE FROM ticket_tiers; DELETE FROM events;`);

const tiersById = new Map(ticketTiers.map((tier) => [tier.id, tier]));
for (const event of eventsData) {
  db.prepare(`INSERT INTO events (id, organizer_id, title, description, venue, city, starts_at, status, image)
    VALUES (?,?,?,?,?,?,?,?,?)`).run(
      event.id, "organizer-77", event.title, event.category, event.venue, event.city,
      event.startsAt, "published", event.image,
    );
  for (const tierId of event.tierIds) {
    const tier = tiersById.get(tierId);
    if (!tier) continue;
    const sold = event.id === "evt-lagos-gospel" && tier.slug === "regular" ? tier.capacity : 0;
    db.prepare(`INSERT INTO ticket_tiers (id, event_id, name, price_kobo, capacity, sold)
      VALUES (?,?,?,?,?,?)`).run(newId(), event.id, tier.name, tier.priceKobo, tier.capacity, sold);
  }
}
console.log(`Group 77 seed done: ${eventsData.length} events, ${ticketTiers.length} tier types.`);
