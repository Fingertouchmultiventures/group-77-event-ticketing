# Build 8 - Refunds, waitlists, expiry, and tests

*Cancellation and queue build. Starts from the finished state of Build 7.*

## Lesson notes
*Build 8 of the project. It uses domain rules for refunds and first-in-first-out
waitlist offers.*
- Apply refund boundaries using the time remaining until the event.
- Release reserved seats exactly once when cancellation or expiry succeeds.
- Process waitlist joins and timed offers in join order.
- Advance the queue when an offer expires.
- Add boundary and repeated-action tests.

## User story
As an attendee on a waitlist, I want the next available ticket to be offered
in join order so that released capacity is handled fairly.

## Given / When / Then

- **Given** a paid booking is cancelled more than seven days before the event
- **When** cancellation is processed
- **Then** the configured 100% refund is returned and the booked seats are
  released once

- **Given** an event is between two and seven days away
- **When** a paid booking is cancelled
- **Then** the configured 50% refund is returned

- **Given** an event is less than two days away
- **When** a paid booking is cancelled
- **Then** the configured 0% refund is returned

- **Given** an offered waitlist entry reaches fifteen minutes
- **When** the expiry processor runs
- **Then** the entry expires and the next waiting attendee is offered the seat

## Deliverables
- Refund calculation in `src/domain/inventory.js`.
- Paid cancellation and inventory release in `src/service/bookingService.js`.
- Pending expiry processing in `src/server.js`.
- FIFO waitlist joins and timed offers in `src/service/waitlistService.js`.
- Unit tests for refunds and waitlist lifecycle behavior.

## Review notes and changes
- The refund boundary is implemented by `refundFor(total, daysToEvent)`:
  more than seven days returns 100%, two to seven days returns 50%, and less
  than two days returns 0%.
- Cancelled seats are released through `releaseTier()`.
- Repeat cancellation is rejected before inventory is released again.
- Pending bookings expire after ten minutes; expired bookings cannot be paid.
- `joinWaitlist()` rejects an active duplicate and assigns a position by
  `MAX(position) + 1`.
- Offer expiry is processed on the server interval and in waitlist/check-in
  route handling.
- Offer acceptance/booking conversion is not fully represented by a separate
  waitlist claim endpoint; the lifecycle currently stops at the offered state.

## Tests or demonstration evidence
- `npm test` passed the refund-policy, waitlist-FIFO, duplicate-entry, and
  expired-offer tests.
- The suite does not currently test cancelled-seat release in a real SQLite
  transaction or a complete offer-to-paid-booking flow.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/user-stories.md`,
`builds/build-7.md`, `builds/build-8.md`, `docs/architecture.md`, and
everything in `src/` and `tests/`.

```text
We are building Build 8 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer.

Read README.md and docs/user-stories.md, then inspect src/domain/inventory.js,
src/service/bookingService.js, src/service/waitlistService.js,
src/repository/bookingsRepo.js, src/server.js, and tests/ before changing
anything.

Build and verify:
1. Refund boundaries at more than 7, exactly 7, exactly 2, and less than 2 days.
2. Paid booking cancellation and one-time seat release.
3. Rejection of repeated cancellation or duplicate inventory release.
4. Ten-minute pending booking expiry.
5. Duplicate waitlist prevention and FIFO queue positions.
6. Fifteen-minute waitlist offers.
7. Expired offers that advance to the next waiting attendee.
8. A controllable clock or now-function for boundary tests.
9. Unit and integration tests for refund and expiry edge cases.

Rules:
- Seats may never be released more than once for a booking.
- Cancellation must not change a non-paid booking.
- Waitlist order must remain stable.
- A waitlist offer must hold the seat or clearly define the timeout lifecycle.
- Complete offer-to-reservation or document its unfinished state.
- Run npm test and waitlist/refund/expiry demonstrations.
- List changed files and the exact boundary cases tested.
```

## Done when
- [x] 100%, 50%, and 0% refund boundaries pass tests.
- [ ] Repeated cancellation cannot release inventory twice in an integration
  test.
- [ ] Pending expiry and payment expiry are tested at the service/API level.
- [x] Duplicate active waitlist entries are rejected.
- [x] Queue positions retain join order.
- [ ] Fifteen-minute offers expire and advance the queue in a service test.
- [ ] The offer-to-reservation lifecycle is tested end to end.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 7](build-7.md) · [Build 9](build-9.md)
