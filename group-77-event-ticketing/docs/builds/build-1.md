# Build 1 - Domain core in the terminal

*Foundation build. Start from an empty project.*

## Lesson notes
- Initialize the Node.js JavaScript project with ES modules.
- Model tickets and booking rules in pure domain modules.
- Define domain errors, unique booking references, booking states, inventory
  calculations, refund rules, and first-in-first-out waitlist behaviour.
- Keep domain code independent from HTTP and SQLite.

## User story
As an attendee, I want to reserve available tickets so that a booking cannot
exceed the tier's capacity.

## Given / When / Then
- **Given** a tier has 10 capacity and 0 sold seats
- **When** an attendee reserves 2 seats
- **Then** 8 seats remain

- **Given** one seat remains and an attendee requests 2 seats
- **When** the inventory check is applied
- **Then** the operation reports `SOLD_OUT` and does not increase sold seats

- **Given** a pending booking
- **When** a valid transition is applied
- **Then** it can move to paid or expired, following the defined state machine

- **Given** a waitlist with Ada first and Bayo second
- **When** the next waiting entry is selected
- **Then** Ada is offered the seat before Bayo

## Deliverables
- Node.js project setup and ES module structure.
- Event, ticket-tier, and configuration data.
- Domain modules for errors, identifiers, booking states, inventory, refunds,
  and a waitlist queue.
- Terminal demo and domain unit tests.
- No HTTP server or database I/O in the domain layer.

## Review notes and changes
- The implementation uses domain functions in `src/domain/` and must remain
  independent of `src/routes`, `src/service`, and SQLite.
- Inventory quantity validation rejects zero, negative, and non-integer values.
- `refundFor()` implements 100% above seven days, 50% from two to seven days,
  and 0% below two days.
- Booking references and mock payment references are generated as unique IDs.
- Event discovery and HTTP behavior belong to Builds 2–4 and should not be
  represented as terminal-only domain work in this build.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/build.md`,
`docs/milestones.md`, `docs/user-stories.md`, and `builds/build-1.md`.

```text
We are building Build 1 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer. No third-party
packages, HTTP server, or database are allowed in this build.

Read README.md and builds/build-1.md, then inspect src/domain/, data/,
scripts/demo.js, and scripts/seed.js before changing anything.

Build and verify:
1. Pure domain modules for domain errors and machine-readable error codes.
2. Unique booking and mock-payment identifiers using node:crypto.
3. Capacity validation and sold-seat calculations.
4. Booking state transitions for pending, paid, cancelled, and expired states.
5. Refund calculations of 100%, 50%, and 0%.
6. A first-in-first-out waitlist that can offer the next person in order.
7. scripts/demo.js, with a clear sold-out and refund demonstration.
8. Unit tests for capacity, over-booking, invalid quantities, state changes,
   refunds, identifiers, and waitlist behavior.

Rules:
- Domain modules must not import HTTP, repositories, SQLite, or browser code.
- Money must be stored and calculated in whole kobo.
- Failed operations must not change inventory or booking state.
- Do not silently change existing behavior.
- Run npm run demo and npm test when finished.
- Explain every file you changed and the doubts or corrections found.
```

## Tests or demonstration evidence
- `npm run demo` exercises inventory, the sold-out boundary, waitlist order,
  refund amounts, and tier loading.
- `npm test` runs the inventory, booking-state, and waitlist unit tests.
- The domain modules do not import HTTP or database modules.

## Done when
- [x] The `scripts/demo.js` command runs successfully.
- [x] `seatsLeft(10, 2)` returns 8.
- [x] Over-capacity and invalid quantity requests throw `SOLD_OUT` or
  `VALIDATION_ERROR`.
- [x] Valid and invalid booking state transitions are tested.
- [x] Waitlist joins assign first-in-first-out positions.
- [x] Refund boundaries are tested.
- [x] Domain tests run without starting the server or opening the database.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 2](build-2.md)