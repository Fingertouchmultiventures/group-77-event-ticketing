import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";

const dbPath = process.env.DB_PATH || "./data/group77.db";
fs.mkdirSync("./data", { recursive: true });
export const db = new DatabaseSync(dbPath);
globalThis.__g77db = db;

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('attendee','organizer','staff')));
    CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, organizer_id TEXT NOT NULL, title TEXT NOT NULL, description TEXT, category TEXT, venue TEXT, city TEXT, starts_at TEXT NOT NULL, ends_at TEXT, schedule TEXT, organizer_name TEXT, status TEXT NOT NULL DEFAULT 'draft', image TEXT);
    CREATE TABLE IF NOT EXISTS ticket_tiers (id TEXT PRIMARY KEY, event_id TEXT NOT NULL, name TEXT NOT NULL, description TEXT, price_kobo INTEGER NOT NULL CHECK(price_kobo >= 0), capacity INTEGER NOT NULL CHECK(capacity > 0), sold INTEGER NOT NULL DEFAULT 0 CHECK(sold >= 0), is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)), seats_per_unit INTEGER NOT NULL DEFAULT 1 CHECK(seats_per_unit > 0), CHECK(sold <= capacity));
    CREATE TABLE IF NOT EXISTS bookings (id TEXT PRIMARY KEY, ref TEXT UNIQUE NOT NULL, user_id TEXT NOT NULL, tier_id TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty > 0), total_kobo INTEGER NOT NULL CHECK(total_kobo >= 0), status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, booking_id TEXT NOT NULL, mock_ref TEXT, amount_kobo INTEGER NOT NULL CHECK(amount_kobo >= 0), status TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS waitlist (id TEXT PRIMARY KEY, tier_id TEXT NOT NULL, user_id TEXT NOT NULL, position INTEGER NOT NULL CHECK(position > 0), status TEXT NOT NULL DEFAULT 'waiting', offered_until INTEGER, UNIQUE(tier_id, user_id));
    CREATE TABLE IF NOT EXISTS checkins (id TEXT PRIMARY KEY, booking_id TEXT UNIQUE NOT NULL, staff_id TEXT NOT NULL, scanned_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS staff_assignments (event_id TEXT NOT NULL, staff_id TEXT NOT NULL, PRIMARY KEY (event_id, staff_id));
    CREATE TABLE IF NOT EXISTS catalog_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS password_reset_tokens (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
  `);
  const eventColumns = new Set(db.prepare(`PRAGMA table_info(events)`).all().map((column) => column.name));
  for (const [name, definition] of Object.entries({
    category: "TEXT",
    ends_at: "TEXT",
    schedule: "TEXT",
    organizer_name: "TEXT",
  })) {
    if (!eventColumns.has(name)) db.exec(`ALTER TABLE events ADD COLUMN ${name} ${definition}`);
  }
  const tierColumns = db.prepare(`PRAGMA table_info(ticket_tiers)`).all();
  if (!tierColumns.some((column) => column.name === "is_active")) {
    db.exec(`ALTER TABLE ticket_tiers ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1))`);
  }
  if (!tierColumns.some((column) => column.name === "description")) {
    db.exec(`ALTER TABLE ticket_tiers ADD COLUMN description TEXT`);
  }
  if (!tierColumns.some((column) => column.name === "seats_per_unit")) {
    db.exec(`ALTER TABLE ticket_tiers ADD COLUMN seats_per_unit INTEGER NOT NULL DEFAULT 1 CHECK(seats_per_unit > 0)`);
  }
}
