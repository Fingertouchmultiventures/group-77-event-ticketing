import { initDb, db } from "../lib/db.js";
import { eventsData } from "../../data/events.js";
import { getEventTierPriceKobo, ticketTiers } from "../../data/ticketTiers.js";
import { newId } from "../domain/ids.js";
import { hashPassword } from "../lib/auth.js";
import { claimCatalogOwnershipIfUnset } from "./roleService.js";

function getConfiguredAccounts() {
  const configuredSpecs = [
    {
      role: "organizer",
      emailEnv: "ORGANIZER_EMAIL",
      passwordEnv: "ORGANIZER_PASSWORD",
      nameEnv: "ORGANIZER_NAME",
      defaultName: "Ademola Kehinde Matthew",
    },
    {
      role: "staff",
      emailEnv: "STAFF_EMAIL",
      passwordEnv: "STAFF_PASSWORD",
      nameEnv: "STAFF_NAME",
      defaultName: "Event Staff",
    },
  ];

  const configured = [];
  for (const spec of configuredSpecs) {
    const email = process.env[spec.emailEnv]?.trim().toLowerCase();
    const password = process.env[spec.passwordEnv]?.replace(/[\r\n]+$/g, "");
    if (!email || !password || !email.includes("@")) continue;
    configured.push({
      id: newId(),
      name: process.env[spec.nameEnv]?.trim() || spec.defaultName,
      email,
      password,
      role: spec.role,
      syncPassword: true,
    });
  }
  return configured;
}

function getSeedAccounts() {
  const accounts = new Map();
  if (process.env.NODE_ENV !== "production") {
    accounts.set("organizer@g77.local", {
      id: "organizer-77",
      name: "Ademola Kehinde Matthew",
      email: "organizer@g77.local",
      password: "Password123",
      role: "organizer",
      syncPassword: false,
    });
    accounts.set("staff@g77.local", {
      id: "staff-77",
      name: "Demo Staff",
      email: "staff@g77.local",
      password: "Password123",
      role: "staff",
      syncPassword: false,
    });
  }

  for (const account of getConfiguredAccounts()) {
    accounts.set(account.email, account);
  }

  return [...accounts.values()];
}

function upsertSeedAccounts(accounts) {
  for (const user of accounts) {
    const passwordHash = hashPassword(user.password);
    if (user.syncPassword) {
      db.prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?,?,?,?,?)
        ON CONFLICT(email) DO UPDATE SET name=excluded.name, role=excluded.role, password_hash=excluded.password_hash`)
        .run(user.id, user.name, user.email, passwordHash, user.role);
    } else {
      db.prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?,?,?,?,?)
        ON CONFLICT(email) DO UPDATE SET name=excluded.name, role=excluded.role`)
        .run(user.id, user.name, user.email, passwordHash, user.role);
    }
    if (user.role === "organizer" && user.id !== "organizer-77") {
      const stored = db.prepare(`SELECT id FROM users WHERE email=?`).get(user.email);
      if (stored) claimCatalogOwnershipIfUnset(stored.id);
    }
  }
}

/**
 * Syncs environment-configured organizer and staff accounts into the database.
 */
export function syncConfiguredAccounts() {
  initDb();
  const configured = getConfiguredAccounts();
  if (!configured.length) return;
  db.exec("BEGIN IMMEDIATE");
  try {
    upsertSeedAccounts(configured);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  console.log(`Synced configured accounts: ${configured.map((account) => `${account.email} (${account.role})`).join(", ")}`);
}

export function seedCatalog() {
  initDb();
  const catalogOwnerId = db.prepare(`SELECT value FROM catalog_settings WHERE key='owner_id'`).get()?.value || "organizer-77";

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

  const seedAccounts = getSeedAccounts();

  db.exec("BEGIN IMMEDIATE");
  try {
    const currentEventIds = eventsData.map((event) => event.id);
    const currentEventPlaceholders = currentEventIds.map(() => "?").join(",");
    db.prepare(`UPDATE events SET status='archived'
      WHERE organizer_id IN (?, 'organizer-77') AND id LIKE 'evt-%'
        AND id NOT IN (${currentEventPlaceholders})`).run(catalogOwnerId, ...currentEventIds);
    db.prepare(`UPDATE ticket_tiers SET is_active=0
      WHERE event_id IN (
        SELECT id FROM events
        WHERE organizer_id IN (?, 'organizer-77') AND status='archived' AND id LIKE 'evt-%'
      )`).run(catalogOwnerId);

    for (const event of eventsData) {
      db.prepare(`INSERT INTO events
        (id, organizer_id, organizer_name, title, description, category, venue, city, starts_at, ends_at, schedule, status, image)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET organizer_id=excluded.organizer_id, title=excluded.title,
          organizer_name=excluded.organizer_name, description=excluded.description,
          category=excluded.category, venue=excluded.venue, city=excluded.city,
          starts_at=excluded.starts_at, ends_at=excluded.ends_at, schedule=excluded.schedule,
          status=excluded.status, image=excluded.image`).run(
          event.id, catalogOwnerId, event.organizerName, event.title, event.description,
          event.category, event.venue, event.city, event.startsAt, event.endsAt || null,
          event.schedule || null, event.status, event.image,
        );

      const activeTierIds = [];
      for (const tierId of event.tierIds) {
        const tier = tiersById.get(tierId);
        const existingTier = db.prepare(`SELECT id FROM ticket_tiers WHERE event_id=? AND name=?`).get(event.id, tier.name);
        const dbTierId = existingTier?.id || `${event.id}:${tier.slug}`;
        const priceKobo = getEventTierPriceKobo(event, tier);
        activeTierIds.push(dbTierId);
        db.prepare(`INSERT INTO ticket_tiers
          (id, event_id, name, description, price_kobo, capacity, sold, is_active, seats_per_unit)
          VALUES (?,?,?,?,?,?,0,1,?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name, description=excluded.description,
            price_kobo=excluded.price_kobo,
            capacity=MAX(excluded.capacity, ticket_tiers.sold), is_active=1,
            seats_per_unit=excluded.seats_per_unit`).run(
            dbTierId, event.id, tier.name, tier.description, priceKobo, tier.capacity,
            tier.seatsPerUnit || 1,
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

    upsertSeedAccounts(seedAccounts);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  const tierCount = db.prepare(`SELECT COUNT(*) AS count FROM ticket_tiers WHERE is_active=1`).get().count;
  console.log(`Group 77 seed done: ${eventsData.length} events, ${tierCount} active event tiers.`);
}
