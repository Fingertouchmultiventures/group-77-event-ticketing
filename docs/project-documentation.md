# Group 77 Event Ticketing
## Complete Project Documentation

**Project:** Group 77 Capstone — Event Ticketing and Booking  
**Prepared by:** Ademola Kehinde Matthew
**Date:** 4 December 2026
**Implementation:** Node.js 24.21.0+, JavaScript ES modules, SQLite, static HTML/CSS/JavaScript  
**Payment mode:** Simulation only; no real money is charged (Mock payment).

## 1. Executive summary

Group 77 Event Ticketing is a web application for discovering Nigerian events
and managing ticket reservations. Visitors can browse published events and
view event-specific ticket prices. Attendees can create accounts, reserve
tickets, simulate payment, cancel paid bookings under the refund policy, and
join a waitlist. Staff can check in a paid ticket using its signed QR payload.
Organizers can view bookings for events they own.

The application separates the browser interface, HTTP routes, business
services, repositories, domain rules, and SQLite persistence. It uses no
frontend framework and has no external payment gateway. The current catalog
contains seven event records—six published and one unpublished—and eight ticket
types.

## 2. Scope and capabilities

### Event discovery

- Lists published events and supports title, venue, city, and price-based
  discovery and sorting.
- Shows event details, image, starting price, and ticket availability.
- Keeps unpublished events out of public discovery.

### Ticket selection and bookings

- Offers General and Regular individual tickets and six table/package types:
  VIP, Table for 2, Table for 4, Table for 6, Emerald, and Sapphire.
- Calculates tier prices from the event's starting price. Amounts are stored
  as integer kobo to avoid floating-point currency calculations.
- Reserves inventory atomically so concurrent requests cannot oversell the
  last available unit.
- Creates pending reservations with a ten-minute hold. A background task
  expires old reservations, releases inventory once, and advances the waitlist.
  Cancellation also releases inventory.

### Payment simulation, cancellations, and refunds

- Changes an eligible pending booking to paid and stores a mock payment
  reference. No card details or real payment are processed.
- Allows the owner to cancel a paid booking before the event.
- Applies the documented refund policy: 100% more than seven days before the
  event, 50% from two through seven days, and 0% less than two days before it.

### Waitlists and ticket check-in

- Places attendees into a waitlist in joining order and prevents duplicate
  active entries.
- Makes a released place available through a fifteen-minute offer.
- Signs QR ticket payloads and permits staff-only check-in for valid paid
  bookings. A booking can only be checked in once.

### Roles

- **Attendee:** browses events, books and pays, manages tickets, and joins
  waitlists.
- **Organizer:** views bookings associated with events owned by that account.
- **Staff:** scans and validates tickets.
- Public signup creates attendee accounts only; privileged roles are never
  accepted from a browser signup request.
- `npm run provision-role -- <email> <attendee|organizer|staff>` lets an
  operator assign a role to an existing account after the user signs up.
  It requires command-line access to the configured database.

## 3. Architecture and request flow

```text
Browser interface
      |
      v
HTTP server and route handlers
      |
      v
Application services
      |                         \
      v                          v
Repositories                 Domain rules
      |                     inventory, booking
      v                     states, refunds, IDs
SQLite database
```

- **Frontend:** static HTML pages, CSS, browser JavaScript modules, and local
  event images in `public/`.
- **HTTP server:** `src/server.js` serves the UI, API routes, health response,
  CORS preflight requests, and response security headers.
- **Routes:** validate request context, authenticate bearer tokens, enforce
  role restrictions, call services, and format JSON responses.
- **Services:** coordinate operations spanning domain rules and persistence.
- **Repositories:** contain database reads and writes for event and booking
  workflows.
- **Domain:** implements rules that can be tested independently from HTTP and
  the database.
- **Persistence:** SQLite is opened through Node's built-in `node:sqlite`
  support. The schema is created and upgraded by `src/lib/db.js`.

In local development, the Node server serves the frontend and API from one
origin. In deployment, Vercel hosts the static `public/` directory and the
browser sends API requests to the Render service, as selected in
`public/js/config.js`.

## 4. Repository guide

| Location | Responsibility |
|---|---|
| `data/` | Event catalog, ticket tier definitions, and shared configuration. |
| `docs/` | Project documentation, architecture, API summary, milestones, user stories, and build evidence. |
| `public/` | Browser UI, pages, CSS, JavaScript modules, and event images. |
| `scripts/` | Repeatable catalog seed, command-line demo, and lookup benchmark. |
| `src/domain/` | Booking states, errors, IDs, inventory/refund rules, and waitlist queue. |
| `src/lib/` | SQLite initialization, auth/token helpers, QR signing, and sorting. |
| `src/repository/` | SQL access for event and booking records. |
| `src/routes/` | Event, auth, booking, waitlist, check-in, and organizer HTTP handlers. |
| `src/service/` | Authentication, booking/payment, waitlist, and check-in workflows. |
| `tests/` | Automated domain, API, auth, inventory, seed, tier, QR, and waitlist checks. |
| `.env.example` | Names and safe-to-replace placeholders for local environment settings. |
| `.gitignore` | Excludes local dependencies, environment files, generated databases, and deployment metadata. |
| `package.json` | Project metadata, Node engine requirement, and npm scripts. |
| `README.md` | Repository landing page, user stories, team, and local startup directions. |
| `render.yaml` | Render Node service build, start, plan, and environment configuration. |
| `vercel.json` | Static frontend build/output settings for Vercel. |
| `.github/workflows/ci.yml` | GitHub Actions workflow for installing Node and running tests. |

The SQLite database file is generated under `data/` by default and is ignored
by Git. It is not a checked-in source file.

## 5. Data and persistence

### Source data

- `data/events.js` defines seven event records, including publication status,
  event identity, title, venue, city, times, category, description, organizer
  display name, image, base price in kobo, and applicable tier IDs.
- `data/ticketTiers.js` defines eight reusable ticket types, capacity,
  package seat count, descriptions, display color, perks, and price multiplier
  where applicable.
- `data/config.js` defines app name, currency, booking and waitlist durations,
  refund bands, cities, roles, team details, and mock-payment mode.

The seeded database has event-specific ticket-tier rows. The seed maps source
tier IDs to event-tier database IDs and computes each event's actual price.
All seven events are published; six have eight tiers each and DSA has one, for
49 active event-tier rows in a clean seed.

### SQLite tables

| Table | Purpose and key constraints |
|---|---|
| `users` | Account name, unique email, password hash, and role constrained to attendee, organizer, or staff. |
| `events` | Event description, location, dates, organizer ownership, image, and publication status. |
| `ticket_tiers` | Event-specific price in kobo, capacity, sold count, activity state, and seats per package. Checks prevent negative prices, invalid capacity, and sold counts exceeding capacity. |
| `bookings` | Unique booking reference, owner, tier, quantity, total, state, creation time, and hold expiry. |
| `payments` | Mock payment reference, amount in kobo, booking, and result status. |
| `waitlist` | Tier, attendee, queue position, state, and offer expiry; one entry per attendee and tier. |
| `checkins` | Booking, staff account, scan time, and uniqueness per booking to prevent duplicate check-in. |
| `password_reset_tokens` | One-time reset token hashes, account IDs, creation times, and expiry times. |

`initDb()` creates tables and adds supported columns to older databases. The
seed validates event and tier references before changing data, updates known
catalog records transactionally, archives obsolete events/tiers, and preserves
booking history.

## 6. API reference

All API responses are JSON. Protected endpoints use:

```http
Authorization: Bearer <token>
```

### Public endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Server health response. |
| GET | `/api/config` | Public application settings. |
| GET | `/api/tiers` | Eight ticket type definitions. |
| GET | `/api/events-data` | Source event catalog data. |
| GET | `/api/events` | Search and list published events. |
| GET | `/api/events/:id` | Read event details and tier pricing. |
| POST | `/api/auth/signup` | Create an attendee account. |
| POST | `/api/auth/login` | Authenticate and return a signed session token. |
| POST | `/api/auth/password-reset` | Request a one-time email reset link. |
| POST | `/api/auth/password-reset/confirm` | Set a password with a valid reset token. |
| GET | `/api/auth/me` | Return current user profile and refreshed session token. |
| POST | `/api/auth/password-change` | Change the authenticated account's password. |

### Attendee endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/bookings` | Reserve a positive quantity of a tier. |
| POST | `/api/bookings/:id/pay` | Simulate payment for an eligible booking. |
| POST | `/api/bookings/:id/cancel` | Cancel a paid booking and calculate a refund. |
| GET | `/api/my/tickets` | List the signed-in attendee's bookings and paid-ticket QR payloads. |
| POST | `/api/waitlist` | Join a sold-out tier waitlist. |
| POST | `/api/waitlist/:entryId/accept` | Accept an active waitlist offer. |

### Staff and organizer endpoints

| Method | Path | Required role | Purpose |
|---|---|---|---|
| POST | `/api/checkin/scan` | Staff | Validate a signed QR payload and check in its paid booking once. |
| GET | `/api/organizer/bookings` | Organizer | List bookings for events owned by the organizer. |
| GET | `/api/organizer/users` | Organizer | List user accounts and booking counts without password hashes. |
| POST | `/api/organizer/users` | Organizer | Create an attendee, staff, or organizer account directly. |
| DELETE | `/api/organizer/users/:id` | Organizer | Delete a non-owner user account and release held seats. |
| POST | `/api/organizer/roles` | Organizer | Assign `attendee`, `staff`, or `organizer` role to an existing account. |

The API summary in `docs/openapi.md` is the compact route list. Route
implementations are in `src/routes/`.

## 7. Browser interface

| Page or module | Purpose |
|---|---|
| `public/index.html`, `public/js/app.js` | Event discovery, search, and session header links. |
| `public/pages/event.html`, `public/js/tierPicker.js` | Event details and ticket tier selection. |
| `public/pages/auth.html`, `public/js/auth.js` | Signup, login, and reset-link requests. |
| `public/pages/account.html`, `public/js/account.js` | Account summary and authenticated password changes. |
| `public/pages/reset-password.html`, `public/js/reset-password.js` | One-time password reset. |
| `public/js/password-visibility.js`, `public/js/session.js` | Password show/hide toggles and session sync helpers. |
| `public/pages/checkout.html`, `public/js/checkout.js` | Reservation and mock payment API flow. |
| `public/pages/my-tickets.html`, `public/js/my-tickets.js` | Attendee bookings and ticket QR information. |
| `public/pages/organizer.html`, `public/js/organizer.js` | Organizer booking list and team role management. |
| `public/pages/checkin.html`, `public/js/checkin.js` | Staff ticket scan/check-in page. |
| `public/css/style.css` | Shared responsive styling. |
| `public/js/config.js` | Chooses local API origin or configured Render API URL. |
| `public/images/` | Event image assets. |

The browser UI is framework-free. Browser end-to-end automation and responsive
viewport verification have not yet been added to the test suite.

## 8. Security and operational behavior

- Passwords are stored as salted scrypt hashes; raw passwords are not stored or
  recoverable. Reset tokens are random, stored as hashes, one-use, and expire
  after one hour.
- Session tokens and QR payloads are HMAC-signed. Production requires
  `TOKEN_SECRET`, `PASSWORD_PEPPER`, and `QR_SECRET`.
- Public signup cannot grant organizer or staff roles. Protected operations
  validate the signed token and role on the server.
- Payment is a simulation. The service records mock payment information and
  does not send charges or refunds to a payment provider.
- API requests use JSON and bearer authorization. The server applies security
  response headers and handles CORS preflight requests.
- Local seed data creates demo organizer and staff users only when
  `NODE_ENV` is not `production`. The production seed intentionally excludes
  these demo accounts; production deployments can configure `ORGANIZER_EMAIL` /
  `ORGANIZER_PASSWORD` and `STAFF_EMAIL` / `STAFF_PASSWORD` in environment
  variables, and signed-in organizers can assign roles via `/pages/organizer.html`.
- `.env.example` is a template, not a secrets store. `.env` and other local
  `.env*` files are ignored by Git; `.env.example` remains tracked.

## 9. Configuration and local setup

### Requirements

- Node.js 24.21.0 or newer (includes the built-in SQLite module).
- npm.

### Settings

| Variable | Purpose | Default/requirement |
|---|---|---|
| `PORT` | HTTP listen port. | `3000` |
| `DB_PATH` | SQLite database file path. | `./data/group77.db` |
| `TOKEN_SECRET` | Session token signing secret. | Development fallback locally; required in production. |
| `PASSWORD_PEPPER` | Additional password hashing secret. | Development fallback locally; required in production. |
| `QR_SECRET` | Ticket QR signing secret. | Development fallback locally; required in production. |
| `APP_BASE_URL` | Origin used in password reset links. | Required for reset emails; HTTPS in production. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | SMTP server connection. | Required to send reset emails. |
| `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | SMTP login and sender identity. | Required; configure as secrets in Render. |
| `ORGANIZER_EMAIL`, `ORGANIZER_PASSWORD`, `ORGANIZER_NAME` | Optional bootstrap organizer account. | Recommended on Render so an organizer can sign in. |
| `STAFF_EMAIL`, `STAFF_PASSWORD`, `STAFF_NAME` | Optional bootstrap staff account. | Optional; organizers can also promote staff in the UI. |
| `NODE_ENV` | Selects development or production behavior. | Set to `production` on Render. |

The `start` and `seed` npm scripts use Node's `--env-file-if-exists=.env`
option. Copy the example file, replace the placeholder values for local work,
and keep the resulting `.env` private.

### Install and start

```powershell
npm install
Copy-Item .env.example .env
# Replace the placeholder secrets in .env.
npm run seed
npm start
```

By default, the server listens at `http://localhost:3000`. Open the root page
for the UI and `/health` to check the health response. On startup, the server
seeds the catalog if the database has no published events. Run `npm run seed`
to explicitly synchronize the catalog in an existing database.

### Project commands

| Command | Result |
|---|---|
| `npm test` | Runs the Node.js automated test suite. |
| `npm run seed` | Synchronizes local demo event and tier records. |
| `npm run demo` | Demonstrates inventory, waitlist, refund, and tier helpers. |
| `npm run benchmark` | Compares array lookup and map lookup. |
| `npm run provision-role -- <email> <role>` | Changes the role of an existing account; valid roles are `attendee`, `organizer`, or `staff`. |
| `npm start` | Starts the HTTP server and seeds an empty catalog if needed. |

## 10. Tests and verification

Tests use Node's built-in `node:test` and cover API behavior, password/token/QR
helpers, booking state transitions, inventory and overselling, signup roles,
sorting, event tiers/pricing, seed synchronization, duplicate QR scans,
waitlist ordering/expiry, pending-booking expiry, inventory release, and
operator role provisioning.

At the 4 December 2026 review:

- `npm test`: 27 passed, 0 failed.
- `npm run demo`: passed.
- `npm run benchmark`: passed.
- `git diff --check`: passed.

The suite includes a last-seat concurrency test and a production-seed test
that confirms demo organizer/staff accounts are not created. Database-backed
tests cover pending-booking expiry and inventory release, cancellation
releasing inventory once, accepted waitlist offers becoming payable bookings,
and expired offers advancing the queue. Browser-flow evidence remains to be
recorded.

GitHub Actions in `.github/workflows/ci.yml` uses Node 24.21.0 and runs the
test suite on pushes and pull requests.

## 11. Deployment

### Render API

`render.yaml` configures a Node web service, installs dependencies, and runs
the idempotent catalog seed before starting the server. The server also seeds
an empty catalog at startup, so a fresh or reset SQLite database is populated
even if the dashboard overrides the start command. Production seeding does
not create local demo role accounts. Render sets `NODE_ENV=production` and
generates required secrets.

### Vercel frontend

`vercel.json` publishes `public/` as a static site. The API base URL is
configured in `public/js/config.js`; localhost uses the same-origin server,
while deployed use points to the Render API.

## 12. Current completion checklist

- [x] Event discovery, tier selection, authentication, booking, mock payment,
  cancellation, waitlist, organizer query, and QR check-in workflows exist.
- [x] Automated API, domain, tier, seed, role, overselling, QR, and waitlist
  tests pass locally.
- [x] Pending-booking expiry, inventory release, cancellation, and waitlist
  offer lifecycle have database-backed tests.
- [x] An operator CLI can assign attendee, organizer, or staff roles to an
  existing account.
- [x] CI runs the test suite.
- [x] Project setup, components, data, API, and deployment configuration are
  documented here.
- [x] Record a browser walkthrough for account creation, event discovery,
  checkout, organizer bookings, and staff check-in; provide the video with the
  submission evidence.
- [x] Verify the live Render API and Vercel frontend (health and page response;
  final browser demonstration is tracked separately).
- [ ] Replace free Render/SQLite demo persistence before storing real booking
  data.
- [x] Course submission folder link provided to the project owner; the URL is
  intentionally withheld from this public repository.

## Appendix A. Supporting documentation

- `docs/Group-77-Event-Ticketing-Project-Documentation-Final.docx` — formatted
  Microsoft Word version of this complete project documentation.
- `README.md` — project landing page, team, user stories, and startup notes.
- `docs/architecture.md` — short system architecture and role summary.
- `docs/openapi.md` — concise API endpoint summary.
- `docs/user-stories.md` — product backlog and acceptance criteria.
- `docs/milestones.md` and `docs/builds/` — build sequence, lesson notes, and
  acceptance checks.
- `docs/cover-page.md` — capstone cover page.
- `docs/ai-log.md` — AI-assistance, development, and review record.

The deployment uses a free Render service with SQLite on ephemeral storage.
Treat it as a demonstration deployment only: bookings can be lost when the
service restarts or redeploys. The current mock payment flow must not be used
to accept real money.

The browser walkthrough was recorded against a clean local demo database.
The WebM and its Playwright script are delivered separately from the repository
so the video can be attached to the course submission without checking demo
credentials or generated test data into Git.
