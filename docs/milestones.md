# Nine Build Milestones

## Build 1 - Domain Core

**Branch:** `build-1`

**Delivers**
- Node.js project setup
- Domain error types
- Unique booking references
- Inventory and refund rules
- Waitlist queue
- Booking state transitions

**Acceptance**
- Ada can reserve 2 of 10 seats, leaving 8.
- Booking the last seat when none remain returns `SOLD_OUT`.
- Refund calculation follows 100%, 50%, and 0% policy.

**Done**
- Domain modules contain no HTTP or database I/O.
- Demo and domain tests pass.

## Build 2 - Search and First Tests

**Delivers**
- Merge sort implementation
- Event search
- Sort by date, lowest price, and available seats
- Benchmark comparing `Array.find` and `Map.get`
- Unit tests for search and sorting

**Acceptance**
- Search filters title, venue, and city.
- Sorting is deterministic.
- Benchmark script runs without dependencies.

**Done**
- `npm test` and `npm run benchmark` pass.

## Build 3 - Architecture and API State

**Delivers**
- SQLite schema
- Event and booking repositories
- HTTP request and response structure
- Service layer separation

**Acceptance**
- Database tables exist after startup.
- Repository operations update persistence.
- Routes call services rather than containing domain rules.

**Done**
- Architecture document describes the data flow.

## Build 4 - REST API

**Delivers**
- Event search endpoint
- Authentication endpoints
- Booking endpoints
- Waitlist and check-in endpoints
- Consistent JSON errors

**Acceptance**
- `/health` returns a successful response.
- `/api/tiers` returns all eight ticket types.
- Protected routes reject unauthenticated users.

**Done**
- API pages and error codes are documented.

## Build 5 - SQLite and Data Integrity

**Delivers**
- Seeded events and ticket tiers
- Inventory reservation under concurrent-style database updates
- Booking expiry
- Password and QR security helpers

**Acceptance**
- Repeated seeds do not create duplicate event or tier records.
- No booking can reserve more seats than remain.
- Expired bookings release inventory.

**Done**
- Seed output is successful and database constraints are validated.

## Build 6 - Frontend Discovery

**Delivers**
- Responsive event listing
- Search, city, price, and sort controls
- Ticket tier selection
- Empty and sold-out states

**Acceptance**
- User can browse published events.
- User can select a ticket tier and quantity.
- Interface is usable on a narrow screen.

**Done**
- Frontend loads without framework dependencies.

## Build 7 - Login and Roles

**Delivers**
- Signup and login pages
- Password hashing
- Signed bearer tokens
- Attendee, organizer, and staff routes

**Acceptance**
- Duplicate emails are rejected.
- Passwords are hashed, never stored in plain text.
- Roles receive the correct protected access.

**Done**
- Authentication tests pass and role checks are present.

## Build 8 - Refunds and Waitlists

**Delivers**
- Paid booking cancellation
- Refund percentages
- Seat release
- Waitlist position and timed offers
- Offer expiry processing

**Acceptance**
- Cancellation after paid status releases capacity.
- Refund is 100% over 7 days, 50% from 2-7 days, and 0% below 2 days.
- Waitlist entries retain FIFO order.

**Done**
- Refund and waitlist tests pass.

## Build 9 - QR Check-in and Delivery

**Delivers**
- Signed QR payload
- Staff check-in route
- Duplicate scan rejection
- Demo walkthrough
- Deployment and submission documentation

**Acceptance**
- Signed payload identifies a valid paid booking.
- Invalid, unpaid, unknown, and repeated tickets are rejected.
- Project starts with `npm start`.

**Done**
- Health and tier endpoints are verified.
- Tests, seed, demo, and benchmark run.
- README and cover page are complete.
