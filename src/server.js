import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { initDb, db } from "./lib/db.js";
import { handleEvents } from "./routes/eventsRoutes.js";
import { handleAuth } from "./routes/authRoutes.js";
import { handleBookings } from "./routes/bookingsRoutes.js";
import { handleMisc } from "./routes/miscRoutes.js";
import { expireOffers } from "./service/waitlistService.js";
import { expirePendingBookings } from "./service/bookingExpiryService.js";
import { seedCatalog, syncConfiguredAccounts } from "./service/catalogSeedService.js";
import { ticketTiers } from "../data/ticketTiers.js";
import { eventsData } from "../data/events.js";
import { config } from "../data/config.js";
import { checkRateLimit, clientIp, pruneRateLimits } from "./lib/rateLimit.js";

initDb();
const hasPublishedEvents = db.prepare(`SELECT 1 FROM events WHERE status='published' LIMIT 1`).get();
if (!hasPublishedEvents) seedCatalog();
syncConfiguredAccounts();
const PORT = process.env.PORT || 3000;
const API_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE) || 300;
const AUTH_LIMIT_PER_MINUTE = Number(process.env.AUTH_RATE_LIMIT_PER_MINUTE) || 20;
const publicDir = path.join(process.cwd(), "public");
const mime = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
};

const pageAliases = new Set(["/login", "/login.html", "/signup", "/signup.html", "/auth", "/auth.html"]);

setInterval(() => {
  pruneRateLimits();
  expirePendingBookings();
  expireOffers();
}, 60000);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' https://images.unsplash.com; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'");
  if (url.pathname.startsWith("/api/") || url.pathname === "/health") {
    res.setHeader("Cache-Control", "no-store");
  }
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }
  if (url.pathname.startsWith("/api/")) {
    const ip = clientIp(req);
    const checks = [checkRateLimit(`api:${ip}`, API_LIMIT_PER_MINUTE, 60000)];
    // Sign-up, login and password-reset are the brute-force targets, so they get a tighter budget.
    if (req.method === "POST" && url.pathname.startsWith("/api/auth/")) {
      checks.push(checkRateLimit(`auth:${ip}`, AUTH_LIMIT_PER_MINUTE, 60000));
    }
    const blocked = checks.find((check) => !check.allowed);
    if (blocked) {
      res.writeHead(429, { "Content-Type": "application/json", "Retry-After": String(blocked.retryAfterSeconds) });
      return res.end(JSON.stringify({ error: "RATE_LIMITED", message: "Too many requests. Please wait a moment and try again." }));
    }
  }
  let body = {};
  let invalidJson = false;
  if (["POST", "PATCH"].includes(req.method)) {
    const raw = await new Promise((resolve) => {
      let data = "";
      req.on("data", (chunk) => { data += chunk; });
      req.on("end", () => resolve(data));
    });
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      invalidJson = Boolean(raw);
      body = {};
    }
  }
  if (invalidJson) {
    res.writeHead(400, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "INVALID_JSON", message: "Request body contains invalid JSON." }));
  }
  if (url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, group: "Group 77", members: ["Ademola Kehinde Matthew", "Adesanmi Dorcas Taiwo"] }));
  }
  if (url.pathname === "/api/tiers") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(ticketTiers));
  }
  if (url.pathname === "/api/config") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(config));
  }
  if (url.pathname === "/api/events-data") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(eventsData));
  }
  if ((url.pathname === "/api/events" || url.pathname.startsWith("/api/events/")) && req.method === "GET") return handleEvents(req, res, url);
  if (url.pathname.startsWith("/api/auth")) return handleAuth(req, res, url, body);
  if (url.pathname.startsWith("/api/bookings") || url.pathname === "/api/my/tickets") return handleBookings(req, res, url, body);
  if (url.pathname.startsWith("/api/waitlist") || url.pathname.startsWith("/api/checkin") || url.pathname.startsWith("/api/organizer")) return handleMisc(req, res, url, body);

  if (url.pathname.startsWith("/api/")) {
    res.writeHead(404, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "NOT_FOUND", message: "API route not found." }));
  }

  if (pageAliases.has(url.pathname)) {
    res.writeHead(302, { Location: "/pages/auth.html", "Cache-Control": "no-store" });
    return res.end();
  }

  let filePath = path.join(publicDir, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
  if (!filePath.startsWith(publicDir + path.sep) && filePath !== publicDir) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // A missing file with an extension is a real 404; only extension-less paths fall back to the home page.
    if (path.extname(url.pathname)) {
      res.writeHead(404, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
      return res.end("Not found");
    }
    filePath = path.join(publicDir, "index.html");
  }
  const extension = path.extname(filePath);
  const stat = fs.statSync(filePath);
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  // Always revalidate so every tab and every CDN edge serves the latest deploy.
  const headers = {
    "Content-Type": `${mime[extension] || "text/plain"}${[".html", ".css", ".js", ".json"].includes(extension) ? "; charset=utf-8" : ""}`,
    "Cache-Control": "no-cache",
    ETag: etag,
  };
  if (req.headers["if-none-match"] === etag) {
    res.writeHead(304, headers);
    return res.end();
  }
  res.writeHead(200, { ...headers, "Content-Length": stat.size });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Group 77 running on http://localhost:${PORT}`);
});
