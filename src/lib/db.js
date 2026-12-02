import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";

const dbPath = process.env.DB_PATH || "./data/group77.db";
fs.mkdirSync("./data", { recursive: true });
export const db = new DatabaseSync(dbPath);
globalThis.__g77db = db;

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('attendee','organizer','staff')));
    CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, organizer_id TEXT NOT NULL, title TEXT NOT NULL, description TEXT, venue TEXT, city TEXT, starts_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', image TEXT);
    CREATE TABLE IF NOT EXISTS ticket_tiers (id TEXT PRIMARY KEY, event_id TEXT NOT NULL, name TEXT NOT NULL, price_kobo INTEGER NOT NULL, capacity INTEGER NOT NULL, sold INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS bookings (id TEXT PRIMARY KEY, ref TEXT UNIQUE NOT NULL, user_id TEXT NOT NULL, tier_id TEXT NOT NULL, qty INTEGER NOT NULL, total_kobo INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, booking_id TEXT NOT NULL, mock_ref TEXT, amount_kobo INTEGER NOT NULL, status TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS waitlist (id TEXT PRIMARY KEY, tier_id TEXT NOT NULL, user_id TEXT NOT NULL, position INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'waiting', offered_until INTEGER, UNIQUE(tier_id, user_id));
    CREATE TABLE IF NOT EXISTS checkins (id TEXT PRIMARY KEY, booking_id TEXT UNIQUE NOT NULL, staff_id TEXT NOT NULL, scanned_at INTEGER NOT NULL);
  `);
}
