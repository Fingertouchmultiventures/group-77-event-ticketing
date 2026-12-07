# AI and Build Log

This file records significant prompts, responses, changes, and review work for
the project. The project author reports that application code was handwritten,
with VS Code Copilot used for suggestions, explanations, fixes, and debugging.

## Development method

- The project author wrote and edited application code by hand.
- VS Code Copilot assisted with code suggestions, explanations, debugging, and
  documentation.
- The author reviewed diffs, corrected suggestions, and tested behavior rather
  than treating Copilot output as automatically correct.
- Some later maintenance changes were drafted and applied with Copilot during
  review sessions; the author is responsible for reviewing and understanding
  those changes before submission.

## Entry 1 - Project brief

- **Asked:** Transform the capstone project brief into an implementable event ticketing application.
- **Received:** Requirements, tier and event data, domain rules, API structure, frontend pages, tests, and documentation.
- **Wrong or changed:** The team must inspect and test every generated change.
- **Outcome:** Implementation and README are now in the repository.

## Entry 2 - Domain build

- **Asked:** Implement inventory, booking states, refunds, waitlists, identifiers, and domain errors.
- **Received:** Pure JavaScript domain modules and unit tests.
- **Wrong or changed:** Refund and sold-out boundaries were checked in tests.
- **Outcome:** Domain tests pass.

## Entry 3 - Persistence and API

- **Asked:** Add SQLite persistence and REST routes.
- **Received:** Database initialization, seed data, repositories, services, authentication, and route handlers.
- **Wrong or changed:** Review database constraints and route authorization.
- **Outcome:** Seed, demo, tests, health endpoint, and tier endpoint pass.

## Entry 4 - Frontend

- **Asked:** Add pages for events, accounts, tickets, checkout, organizer sales, and staff check-in.
- **Received:** Static HTML, CSS, and JavaScript pages.
- **Wrong or changed:** Browser flows require manual team verification.
- **Outcome:** Frontend pages are present.

## Entry 5 - Submission alignment

- **Asked:** Align repository documentation with the nine-build course brief.
- **Received:** Milestones, backlog, architecture, API summary, cover page, and this log.
- **Wrong or changed:** Claims and completion status must be verified against the live project.
- **Outcome:** Submission documents are ready for team review.

## Review entry - 2 December 2026

- **Asked:** Review the project against the nine-class course brief and prepare a
  build guide.
- **Received:** A nine-class working guide was added at `docs/builds/build.md`, with
  Given/When/Then checks, completion criteria, and a snapshot of verified gaps.
- **Verified:** `npm test` reports 13 passing tests and 2 failing tier tests.
  The tier tests expect eleven tiers; the current tier data contains eight.
- **Review findings:** The event data references removed tier IDs, the Render
  start command runs a destructive seed script, the configured Render Node
  version does not meet the package engine requirement, and account signup lets
  the client select privileged roles. Checkout is not yet connected to the
  booking/payment API flow.
- **Next:** The team must confirm the intended tier catalog, fix the
  implementation and configuration issues, run end-to-end checks, and update
  this log with the actual review and results. Document Copilot assistance
  honestly while recording team-written, reviewed, and tested changes.

## Review entry - 3 December 2026

- **Verified:** `npm test` reports 21 passing tests, including 8-tier catalog
  checks, overselling, privileged signup, role denial, malformed JSON,
  unknown routes, seed migration, and duplicate QR scan rejection.
- **Verified:** `npm run demo` and `npm run benchmark` pass.
- **Verified:** repeated seed runs keep 22 active event tiers without
  duplicates and preserve existing bookings during event renames.
- **Verified:** `/health` and `/api/tiers` return successful responses;
  unknown API paths return 404 and malformed JSON returns 400.
- **Changed:** signup creates attendee accounts only; privileged role
  assignment is no longer accepted from a browser request.
- **Changed:** staff-only QR check-in, production secrets, secure response
  headers, safe seed behavior, waitlist offer acceptance, and Node 24 Render
  configuration were implemented.
- **Changed:** checkout uses the real booking/payment API and paid tickets
  return signed QR payloads.
- **Changed:** GitHub Actions CI runs `npm test` on pushes and pull requests.
- **Event and seed review:** event IDs and ticket-tier references are checked
  for consistency. The seed validates source data, migrates renamed demo
  events, and archives obsolete tiers rather than deleting ticket history.

## Review entry - 4 December 2026

- **Requested:** Check the edited project against the complete capstone, correct
  inconsistencies, and prepare concise project documentation.
- **Changed:** `npm start` starts the server without rerunning the seed.
  Render's build command seeds the catalog, and production seeding excludes
  development organizer and staff accounts. Local `start` and `seed` scripts
  load `.env`; `.gitignore` keeps local environment files out of version
  control while retaining `.env.example`.
- **Verified:** `npm test` reports 24 passing tests; `npm run demo`,
  `npm run benchmark`, and `git diff --check` pass.
- **Follow-up changes:** Pending bookings now expire transactionally, release
  inventory once, and advance the waitlist. Waitlist offer acceptance and
  expiration use transactions. Checkout now loads its API configuration.
- **Operator tooling:** Added `npm run provision-role -- <email> <role>` to
  update the role of an existing account; it does not create accounts or allow
  public self-assignment.
- **Verified:** The complete suite now reports 27 passing tests, including
  database-backed expiry, cancellation, waitlist offer/payment, expired-offer
  advancement, and role-provisioning coverage. `npm run demo` and
  `npm run benchmark` also pass.
- **Verified:** The hosted Render health endpoint and Vercel frontend both
  returned HTTP 200. This confirms availability, not durable production
  storage; Render's free SQLite storage remains demonstration-only.
- **Recorded:** A 38-second browser walkthrough demonstrates account creation,
  event discovery, mock checkout, organizer bookings, and staff QR check-in.
  The WebM and its Playwright script are delivered separately for submission.
- **Documentation:** Updated the complete project guide and generated a
  refreshed Microsoft Word document from it. The team supplied the course
  submission folder link privately; it is intentionally omitted from public
  repository documentation.
- **Deployment follow-up:** The live Render health route returned HTTP 200,
  but `/api/events` returned an empty list while `/api/events-data` contained
  the catalog. Updated Render to run the idempotent production seed at service
  startup, then verified locally in production mode that the API returns six
  published events and creates no demo accounts. The hosted result will be
  rechecked after Render redeploys.
- **Startup safeguard:** The server now seeds its catalog if the database has
  no published events, even when Render's dashboard overrides `render.yaml`.
  The API test confirms a fresh server returns six published events.

## Review entry - 7 December 2026 (final delivery)

- **Asked:** Why Vercel never deployed, why Render looked different in each
  tab, why only attendee accounts could sign in, and what in the course guide
  (`Software development.pdf`) was still pending before submission.
- **Came back:** Vercel failed on every build because its Root Directory
  setting named a folder that does not exist; Render was connected to a
  different repository; sign-up ignored the role field; pages had no cache
  headers. Against the guide, rate limiting (Build 9) and staff being assigned
  to events (staff role definition) were missing.
- **What was wrong / what we changed:** Role sign-up now needs an access code,
  because a first draft that let anyone pick "organizer" would hand out
  user-deletion powers. Added a plain-JavaScript rate limiter, a
  `staff_assignments` table with an organizer dashboard section, and tests for
  both (32 passing). The duplicate-scan test had to be updated because staff
  now need an assignment. Node requirement relaxed from 24.21 to the guide's
  22.13+.
- **Still open:** `nodemailer` (password-reset email) is an outside package,
  while the guide says none are needed; the course pull-request-per-build
  history was not recreated.
