# Build 4 - Working REST API

*REST API build. Starts from the finished state of Build 3.*

## Lesson notes
*Build 4 of the project. Starts from the finished state of Build 3.*
- Expose authentication, event, booking, waitlist, and organizer routes.
- Apply authentication and role checks.
- Return JSON success and error responses.
- Serve the public web interface.

## User story
As an attendee, I want to reserve and pay for a ticket through the API so that
the booking status is recorded without a real-money charge.

## Given / When / Then
- **Given** the attendee is signed in and enough seats remain
- **When** the attendee reserves a positive quantity of a ticket tier
- **Then** a pending booking is created for ten minutes

- **Given** a pending, unexpired booking owned by the attendee
- **When** mock payment is submitted
- **Then** the booking becomes paid and a mock payment reference is returned

- **Given** a protected request has no valid bearer token
- **When** the API handles it
- **Then** it returns 401 and no booking or role operation is performed

- **Given** a request has invalid JSON or invalid fields
- **When** the API handles it
- **Then** it returns a clear 400-style client error and no booking is created

## Deliverables
- API endpoints for event discovery, signup/login, booking, mock payment,
  cancellation, and role-appropriate operations.
- JSON error objects containing `error` and `message`.
- Bearer-token authentication and organizer/staff role checks.
- Static public pages served by the same Node.js server.
- API route documentation in `docs/openapi.md`.

## Review notes and changes
- Public routes include `/health`, `/api/tiers`, `/api/config`,
  `/api/events-data`, `/api/events`, and auth signup/login.
- Authenticated attendee routes include booking, pay, cancel, my tickets, and
  waitlist.
- Staff/check-in and organizer routes are implemented in `handleMisc`.
- Signup currently accepts a requested role from the request body. Privileged
  role assignment is not yet server-controlled and must be corrected before
  claiming secure role behavior.
- Malformed JSON is currently converted to `{}` instead of a dedicated
  `INVALID_JSON` 400 response. Invalid fields may therefore receive a validation
  response, but the API should distinguish malformed JSON explicitly.
- Unknown API paths and missing static files need a 404 rule; the current SPA
  fallback may return the index page for unknown paths.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/openapi.md`,
`docs/architecture.md`, `docs/user-stories.md`, `builds/build-4.md`, and
everything in `src/`.

```text
We are building Build 4 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer. No third-party
framework or payment package is allowed.

Read docs/openapi.md and docs/architecture.md first. Inspect src/, public/,
tests/, and scripts/ before making changes. Follow the existing route ->
service -> repository -> SQLite structure.

Build and verify:
1. Public event discovery, tier, configuration, signup, and login routes.
2. Attendee booking, mock payment, cancellation, and my-tickets routes.
3. Waitlist and organizer routes.
4. Staff check-in routing with server-side authorization.
5. Positive-integer quantity validation and inventory protection.
6. Ten-minute pending booking expiry.
7. JSON success responses and { error, message } failures.
8. HTTP 401 for missing authentication and 403 for insufficient roles.
9. API integration tests that start the real server on a free port.

Rules:
- Mock payment must never charge real money.
- Only the booking owner can pay or cancel their booking.
- Do not accept privileged roles from signup until server-controlled
  assignment is implemented.
- Return clear 400 errors for malformed JSON and invalid fields.
- Unknown API paths must return JSON 404.
- Run npm test and demonstrate /health and the main booking flow.
- List every file changed, test result, and uncertain requirement.
```

## Tests or demonstration evidence
- The route handlers and API summary are present.
- No route-level HTTP integration suite was found in `tests/`.
- Authentication helpers have unit coverage, but protected HTTP routes need
  repeatable integration checks.
- `/health`, `/api/tiers`, and the main booking flow should be demonstrated
  with a running server.

## Done when
- [x] Every documented route and HTTP method exists.
- [x] Quantity must be a positive integer.
- [x] Sold-out and over-capacity quantities are rejected.
- [x] The booking reference is unique.
- [x] Reserved seats are deducted from availability.
- [ ] Pending bookings expire after ten minutes and expiry is integration-tested.
- [ ] Protected routes return 401 for missing or invalid authentication.
- [x] Insufficient roles return 403.
- [ ] Mock payment charges no real money and updates only the owner's booking,
  verified through an API integration test.
- [x] Malformed JSON and invalid fields return clear client errors.
- [ ] API documentation matches every implemented route and response behavior.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 3](build-3.md) · [Build 5](build-5.md)