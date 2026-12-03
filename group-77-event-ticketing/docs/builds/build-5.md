# Build 5 - SQLite and the overselling fix

*Persistence and concurrency build. Starts from the finished state of Build 4.*

## Lesson notes
*Build 5 of the project. Builds on the HTTP API and persistent storage.*
- Use SQLite tables and constraints to persist users, events, tiers, bookings,
  payments, waitlists, and check-ins.
- Seed repeatable development data, but distinguish development seeding from
  production startup.
- Use an atomic conditional update for inventory so overselling is prevented.
- Release pending inventory when a booking expires.
- Store passwords as salted hashes and sign bearer tokens and QR payloads.

## User story
As an attendee, I want inventory to be checked during the reservation update so
that two simultaneous requests cannot reserve the final seat.

## Given / When / Then

- **Given** exactly one seat remains and two requests attempt to reserve it
- **When** both requests update the tier
- **Then** exactly one reservation succeeds and the tier's sold count becomes
  its capacity

- **Given** a pending booking reaches its expiry time
- **When** the expiry process runs
- **Then** the booking becomes expired and its reserved seats return to
  inventory

- **Given** the seed script is run more than once
- **When** development data is inspected
- **Then** the seed process recreates a known demo set rather than accumulating
  duplicate event or tier records

## Deliverables
- SQLite schema in `src/lib/db.js`.
- Event and tier seeding in `scripts/seed.js`.
- Repository reservation update in `src/repository/bookingsRepo.js`.
- Booking expiry processing in `src/server.js`.
- Password, bearer-token, and QR signature helpers in `src/lib/auth.js` and
  `src/lib/qr.js`.
- Database constraints for unique emails, booking references, waitlist entries,
  and one check-in per booking.

## Review notes and changes
- The final-seat check is represented by `UPDATE ... WHERE
  (capacity - sold) >= ?`; it is a server-side atomic SQLite update.
- The seed script currently deletes existing bookings, payments, check-ins,
  waitlists, tiers, and events before recreating demo data. It is destructive
  and must not be run automatically against real or persistent user data.
- The repository currently contains eight implemented tier objects, while
  `tests/tiers.test.js` expects eleven. The tier catalog, data, tests, and
  documentation must be agreed and updated together.
- `package.json` requires Node 24.21.0 or newer and `render.yaml` uses
  `NODE_VERSION=24.21.0`, so local and deployed runtimes are aligned.
- Development authentication and QR secrets use source-code fallbacks. Real
  deployments provide `TOKEN_SECRET`, `PASSWORD_PEPPER`, and `QR_SECRET`
  outside source control.

## Tests or demonstration evidence
- `npm test` was run on 3 December 2026: 19 tests passed.
- The tier catalog contains 8 tier types and 22 seeded event-tier records.
- The tier test suite uses kobo values correctly.
- Password, token, QR, inventory, booking-state, refund, sorting, and waitlist
  tests passed.
- Seed behavior has not yet been made safe for production: the implementation
  resets its demo tables on every run.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/user-stories.md`,
`builds/build-4.md`, `builds/build-5.md`, `docs/architecture.md`, and
everything in `src/`.

```text
We are building Build 5 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer.

Read the files above and inspect src/lib/db.js, src/repository/,
src/service/bookingService.js, scripts/seed.js, scripts/demo.js, data/,
tests/, and package.json before changing anything.

Build and verify:
1. SQLite tables for users, events, ticket tiers, bookings, payments,
   waitlists, and check-ins.
2. PRIMARY KEY, UNIQUE, CHECK, and appropriate constraints.
3. Parameterized SQL for every repository operation.
4. One atomic conditional inventory update for ticket reservations.
5. Exactly one success and sold-out results for competing last-seat requests.
6. Safe repeated development seeding without duplicate records.
7. Pending expiry that releases seats exactly once.
8. Password, bearer-token, and QR security helper tests.
9. An oversell test that fails if the atomic update is removed.

Rules:
- Fix overselling in SQLite, not with a JavaScript lock or double-check.
- Never reset user data in production startup.
- Do not use real credentials or secrets in source files.
- Data must survive a normal server restart.
- Resolve the tier-catalog mismatch before claiming the tests pass.
- Run npm test, npm run seed, npm start, and npm run demo.
- List changed files, test results, and unsafe behavior found.
```

## Done when
- [x] Exactly one of two final-seat reservations succeeds in a repeatable
  concurrent-style test.
- [ ] Pending-booking expiry returns inventory and prevents later payment in
  an automated integration test.
- [x] Repeated seed runs do not leave duplicate event or tier records.
- [x] Database constraints and reserved-seat rules are reviewed.
- [x] The tier catalog and tier tests contain the same agreed number and values.
- [x] Development and deployment database behavior is explicitly documented.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 4](build-4.md) · [Build 6](build-6.md)
