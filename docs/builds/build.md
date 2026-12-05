# Group 77 Event Ticketing - Nine-Class Build Guide

This is the team's working guide for the nine Build classes in the course brief.
Use it to plan, review, test, and explain the project. It is not evidence that a
class is complete: the team should mark work complete only after reviewing the
code and recording the test or demonstration that proves it.

The application is a mock-payment event ticketing system. It must not process
real payments.

## How to work through each class

1. **Gap lesson:** record the new concept taught and any questions for the
   instructor.
2. **Prompt and build:** describe the required behavior, constraints, and
   acceptance criteria to the coding tool. Keep a copy of the prompt.
3. **Review:** read the changed code, run it and the relevant tests, and record
   defects and corrections. Do not accept code the team cannot explain.
4. **Ship:** commit to `build-N`, open a pull request into `main`, review it, and
   merge only when the class's acceptance checks pass.

Use the user stories in [docs/user-stories.md](docs/user-stories.md) as the
product-level requirements. The scenarios below add class-specific
Given/When/Then checks.

## Build 1 - Domain core in the terminal

**Goal:** establish event and ticket data and model booking, inventory, and
waitlist rules without HTTP or database dependencies.

**First concepts:** Node.js modules, pure functions, arrays and maps, errors,
and big-O lookup reasoning.

**Deliver**
- Event, ticket-tier, and configuration data.
- Booking state transitions, capacity helpers, unique references, and a
  first-in-first-out waitlist model.
- A terminal demo that exercises a basic booking.

**User story:** As an attendee, I want to reserve available tickets so that a
booking cannot exceed the event's capacity.

**Acceptance**
- **Given** a tier has 10 available seats, **when** an attendee reserves 2,
  **then** 8 seats remain.
- **Given** no seats remain, **when** another attendee attempts a reservation,
  **then** the operation reports a sold-out result and does not change capacity.
- **Given** a booking is pending, **when** a valid state transition is applied,
  **then** the resulting state follows the defined booking state machine.

**Done when**
- Core rules can be tested without starting the web server or opening a
  database.
- Invalid quantities and invalid state transitions are rejected.
- The team can explain how ticket capacity and booking references are handled.

## Build 2 - Search, sorting, and first tests

**Goal:** help attendees find events and establish automated checks for the
domain and search behavior.

**First concepts:** `node:test`, assertions, pure functions, comparators, stable
sorting, and acceptance criteria.

**Deliver**
- Event search by title, venue, or city.
- City and price filters, plus date, price, and availability sorting.
- Tests for filters, sort ordering, empty results, and important domain rules.
- A small lookup benchmark, if required by the class exercise.

**User story:** As an attendee, I want to search and filter events so that I can
find an event that suits my location and budget.

**Acceptance**
- **Given** published events include different titles and cities, **when** an
  attendee searches and selects a city, **then** only matching published events
  are returned.
- **Given** multiple matching events have different prices, **when** the
  attendee selects lowest-price sorting, **then** results are ordered from
  lowest to highest.
- **Given** no event matches the criteria, **when** the search runs, **then** an
  empty result is returned and the interface can show an empty state.

**Done when**
- Tests cover search, filtering, and deterministic sorting.
- A test failure points to a specific violated behavior.
- Search terms and dedicated filters have documented, consistent behavior.

## Build 3 - Architecture and booking state

**Goal:** separate request handling, application services, repositories, and
domain rules, and define the server's HTTP behavior.

**First concepts:** HTTP requests and responses, routes, state machines,
separation of concerns, and architecture diagrams.

**Deliver**
- A small Node.js HTTP server and static-file serving.
- Documented flow from browser to route, service, repository, and storage.
- A booking state diagram and a health endpoint.

**User story:** As a developer or operator, I want a health endpoint so that I
can confirm the server is responding.

**Acceptance**
- **Given** the server has started, **when** a client requests `/health`,
  **then** it receives a successful JSON response.
- **Given** a request targets an unknown route, **when** the server handles it,
  **then** it returns a not-found response rather than reporting success.

**Done when**
- Route handlers do not duplicate core booking rules.
- The architecture and state diagrams describe the code that actually runs.
- Startup and unknown-route behavior have been checked.

## Build 4 - Working REST API

**Goal:** expose event, account, booking, payment-simulation, and organizer
operations as documented API routes.

**First concepts:** asynchronous requests, JSON validation, dependency
boundaries, repository design, and REST status codes.

**Deliver**
- API endpoints for event discovery, signup/login, booking, mock payment,
  cancellation, and role-appropriate operations.
- Consistent response shapes for successful requests and errors.
- API documentation that matches implemented routes and response behavior.

**User story:** As an attendee, I want to reserve and pay for a ticket through
the API so that the booking status is recorded.

**Acceptance**
- **Given** a valid attendee request and available inventory, **when** a
  reservation is submitted, **then** the API returns a pending booking.
- **Given** a pending, unexpired booking owned by the attendee, **when** mock
  payment is submitted, **then** the booking becomes paid without charging real
  money.
- **Given** a request has invalid JSON or invalid fields, **when** the API
  handles it, **then** it returns a clear client error and does not create a
  booking.

**Done when**
- Every documented route and method exists and has a verified response.
- Protected routes reject missing or insufficient authorization.
- API documentation is checked against the route handlers.

## Build 5 - SQLite and the overselling fix

**Goal:** persist the application data and protect the final available ticket
from concurrent reservations.

**First concepts:** SQL schema, constraints, transactions, atomic updates,
indexes, and parameterized queries.

**Deliver**
- SQLite tables for users, events, ticket tiers, bookings, payments, waitlists,
  and check-ins.
- Repositories for persistence and an explicit, repeatable development seed
  process.
- A test for two competing requests to reserve the last seat.

**User story:** As an attendee, I want capacity to be checked as part of the
reservation update so that two simultaneous requests cannot oversell a tier.

**Acceptance**
- **Given** exactly one seat remains and two requests attempt to reserve it,
  **when** both are processed, **then** exactly one reservation succeeds.
- **Given** the development seed is run more than once, **when** the database is
  inspected, **then** the team can explain whether it resets demo data or safely
  preserves it.

**Done when**
- Capacity, booking, and payment persistence behavior has automated coverage.
- Seed behavior is documented and is never run as an unintended production
  data-reset step.
- Database constraints and error behavior have been reviewed.

## Build 6 - Frontend on mock data

**Goal:** let users discover events and understand ticket choices through a
responsive browser interface.

**First concepts:** DOM updates, forms, browser modules, accessibility, and
frontend-to-API requests.

**Deliver**
- Event list, search and filter controls, event/tier detail, and ticket
  selection.
- Loading, empty, sold-out, validation, and error states.
- Responsive layouts and accessible labels and controls.

**User story:** As an attendee, I want to see the event and tier I selected so
that I can confirm the right ticket before booking.

**Acceptance**
- **Given** published event data is available, **when** an attendee selects an
  event, **then** the page shows that event's details and ticket tiers.
- **Given** the API is unavailable, **when** the event page loads, **then** the
  user sees an understandable error state rather than a false success.

**Done when**
- Event selection carries the correct event/tier identity into the booking
  flow.
- Core screens have been checked at narrow and wide viewport sizes.
- Browser behavior is verified against the API, not only static sample data.

## Build 7 - Login, roles, and connected app

**Goal:** connect user accounts to the application while enforcing least
privilege for attendees, organizers, and staff.

**First concepts:** password hashing, signed tokens, authorization, secrets, and
the difference between frontend visibility and server-side access control.

**Deliver**
- Signup and login with password hashes and expiring signed sessions.
- Server-side authorization for attendee, organizer, and staff actions.
- Connected account, booking, organizer, and staff pages.

**User story:** As a user, I want access limited to my assigned role so that
only authorized people can perform staff or organizer actions.

**Acceptance**
- **Given** a new visitor signs up, **when** the account is created, **then**
  privileged roles are assigned only through the team's approved process.
- **Given** an attendee calls a staff-only operation, **when** the API checks
  authorization, **then** it denies the request even if the UI is bypassed.
- **Given** the server starts in a deployed environment, **when** required
  secrets are missing, **then** startup fails clearly instead of using a
  published development secret.

**Done when**
- Role assignment cannot be self-selected to gain organizer or staff access.
- Role checks are enforced on the server and covered by tests.
- Production secrets are configured outside source control and have no
  development fallback.

## Build 8 - Refunds, waitlist, expiry, and test suite

**Goal:** define cancellation/refund boundaries, release inventory once, and
advance waitlist offers predictably.

**First concepts:** clocks in tests, edge cases, transactional consistency,
queue ordering, debugging, and scheduled work.

**Deliver**
- Refund policy and cancellation behavior.
- Seat release on cancellation and pending-booking expiry.
- FIFO waitlist entry, timed offers, and handling of expired offers.
- Tests for boundary dates, duplicate actions, and inventory consistency.

**User story:** As an attendee on a waitlist, I want the next available ticket
offered in join order so that released capacity is handled fairly.

**Acceptance**
- **Given** a paid booking is cancelled, **when** its event is more than seven
  days away, **then** the configured full refund is returned and its inventory
  is released exactly once.
- **Given** the event is between two and seven days away, **when** cancellation
  is processed, **then** the configured partial refund is returned.
- **Given** an offer expires, **when** the waitlist processor runs, **then** the
  next eligible attendee is offered the seat.

**Done when**
- Refund boundary behavior and repeated cancellation are tested.
- Expired bookings and waitlist offers do not double-release inventory.
- The seat-offer lifecycle has a defined path from offer to booking or expiry.

## Build 9 - QR check-in, CI, and security

**Goal:** validate paid tickets at entry and prepare a reviewable, repeatable
delivery.

**First concepts:** signing versus encryption, safe secret handling, security
headers, rate limiting, CI, and release evidence.

**Deliver**
- Signed QR payload creation and staff check-in.
- CI that runs the test suite on each proposed change.
- Security and configuration review, a demo walkthrough, and deployment notes.

**User story:** As event staff, I want to scan each valid paid ticket once so
that invalid or repeated tickets are not accepted.

**Acceptance**
- **Given** a signed QR payload represents a paid booking, **when** authorized
  staff scan it, **then** one check-in is recorded.
- **Given** a QR payload is invalid, unpaid, unknown, or already checked in,
  **when** it is scanned, **then** the API rejects it without adding another
  check-in.
- **Given** a pull request is opened, **when** CI runs, **then** tests must pass
  before the change is considered ready to merge.

**Done when**
- Valid, invalid, unpaid, and duplicate scans have tests or repeatable demos.
- Required secrets, authorization, input handling, and response headers have
  been reviewed.
- The team can demonstrate the main attendee, organizer, and staff flows and
  explain known limitations.

## Current project review - 3 December 2026

Verified completion status:

- `npm test`: **21 passed, 0 failed**.
- The agreed catalog contains 8 tier types. Event records reference only
  existing tier IDs, with a unit test for missing references.
- `scripts/seed.js` validates event/tier references, migrates known renamed
  demo events, and archives removed tiers without deleting booking history.
- `render.yaml` uses Node `24.21.0` and supplies production secrets as
  environment-generated values. It no longer seeds automatically at startup.
- Signup always creates an attendee account. Organizer and staff roles require
  a server-controlled assignment process.
- Staff-only QR check-in, signed ticket payloads, mock checkout, and duplicate
  scan rejection are implemented.
- GitHub Actions runs `npm test` for pushes and pull requests.
- `npm run demo` and `npm run benchmark` pass.
- VS Code Copilot was used as a coding assistant; team members wrote,
  reviewed, corrected, tested, and understand the implementation.

Remaining submission evidence:

- Record a browser demonstration of attendee discovery, checkout, organizer
  bookings, and staff check-in.
- Verify the live Render and Vercel deployment URLs.
- Record the final accessible Google Drive submission link.

## Review update - 4 December 2026

- `npm test`: **24 passed, 0 failed**.
- `npm run demo` and `npm run benchmark` pass.
- Corrected the VIP package seat-count expectation, the demo waitlist member,
  and the seed test to reflect six published events.
- `npm start` now starts only the server. Render seeds catalog data during
  build; production seeding does not create development organizer or staff
  accounts.
- Added the project overview at `docs/project-documentation.md` and documented
  waitlist-offer acceptance in the API summary.
- Browser flow evidence, the pending-booking-expiry integration test, and live
  deployment verification remain outstanding.
- The requested commit prefix `c42eef5` was not found in local history or on
  GitHub; this update reviews the current checkout instead.

## Evidence to record for each class

For each `build-N`, keep the prompt, pull request, test command and result, demo
notes, and any team corrections. A class is complete only when its acceptance
checks pass and the team can explain the implementation. The course deadline
listed in the project brief is **Monday, 7 December 2026, 11:59 PM**; the group
leader submits the final, accessible Google Drive link through the course
portal.
