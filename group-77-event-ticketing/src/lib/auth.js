import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "node:crypto";

const secret = process.env.TOKEN_SECRET || (process.env.NODE_ENV === "production" ? "" : "group77-dev-secret-change-me");
const pepper = process.env.PASSWORD_PEPPER || (process.env.NODE_ENV === "production" ? "" : "group77-pepper");
if (process.env.NODE_ENV === "production" && (!secret || !pepper)) {
  throw new Error("TOKEN_SECRET and PASSWORD_PEPPER are required in production.");
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password + pepper, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function checkPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = scryptSync(password + pepper, salt, 64);
  const real = Buffer.from(hash, "hex");
  return test.length === real.length && timingSafeEqual(test, real);
}

export function makeToken(user) {
  const payload = `${user.id}.${user.role}.${Date.now() + 24 * 60 * 60 * 1000}`;
  const signature = createHmac("sha256", secret).update(payload).digest("hex").slice(0, 32);
  return `${payload}.${signature}`;
}

export function readToken(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [userId, role, expiry, signature] = parts;
  const payload = `${userId}.${role}.${expiry}`;
  const expected = createHmac("sha256", secret).update(payload).digest("hex").slice(0, 32);
  if (signature !== expected || Date.now() > Number(expiry)) return null;
  return { userId, role };
}

export function getAuthUser(req) {
  const header = req.headers.authorization || "";
  return readToken(header.replace(/^Bearer\s+/i, ""));
}
