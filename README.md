# Group 77 Event Ticketing

Group 77 Event Ticketing is a JavaScript-based event discovery and ticket booking
project for Nigerian events. It uses mock payments and does not move real money.

## Project Integrity

- Team members are responsible for reviewing, understanding, and completing
  every part of this submission.
- The project author handwrote the application code and used VS Code Copilot
  as an assistant. Changes were reviewed and tested before inclusion.
- No third-party text or code should be copied without its required licence or
  attribution.
- VS Code Copilot assistance is documented in [docs/ai-log.md](docs/ai-log.md).
  The team must understand and be able to explain the submitted implementation.

## Team

- Ademola Kehinde Matthew - Group Leader, coordination, documentation, and backend (fingertouchmultiverse)
- Adesanmi Dorcas Taiwo - frontend and backend (spectredev25-star)

## User Stories

### US-01: Discover events

As an attendee, I want to search and filter published events so that I can find
an event that suits my interests and budget.

**Given** an attendee opens the event page

**When** the attendee enters a search term, city, maximum price, or sort option

**Then** the system shows matching published events

**Done when**
- The event list is displayed.
- Search, city, price, and sorting filters work.
- No unpublished events are shown.
- An empty state is shown when no event matches.

### US-02: View ticket tiers

As an attendee, I want to view a tier's price and available quantity so that I
can choose a suitable ticket.

**Given** a published event has one or more ticket tiers

**When** the attendee opens the event

**Then** the tier name, event-specific price, availability, and table size are displayed

**Done when**
- Tier prices reflect the event's starting price and the selected ticket type.
- Table totals do not exceed the per-person price multiplied by table size.
- Remaining inventory distinguishes ticket seats from table packages.
- General is the early-entry price; Regular is 25% above that event's base.
- VIP, Emerald, and Sapphire are table packages for 8, 10, and 12 guests.
- Sold-out tiers are clearly marked.

### US-03: Create an account

As a visitor, I want to sign up with a valid account so that I can make bookings.

**Given** the visitor has opened the sign-up page

**When** a valid name, email, and password are submitted

**Then** the account is created and the visitor receives an authenticated session
with the attendee role

**Done when**
- Required fields are validated.
- Passwords must contain at least eight characters.
- Duplicate email addresses are rejected.
- Passwords are stored only as secure hashes.
- Attendees can sign up freely. Organizer and staff sign-up is available from
  the same form but requires the matching access code
  (`ORGANIZER_SIGNUP_CODE` / `STAFF_SIGNUP_CODE`), which only the project owner
  sets on the server. Unknown roles and wrong codes are rejected.
- Organizers can also create accounts and change roles from their dashboard.

### US-04: Reserve a ticket

As an attendee, I want to reserve seats before checkout so that they are held
for me while I complete payment.

**Given** the attendee is signed in and enough seats remain

**When** the attendee reserves a positive quantity of a ticket tier

**Then** a pending booking is created for ten minutes

**Done when**
- Quantity must be a positive integer.
- Sold-out or over-capacity quantities are rejected.
- The booking reference is unique.
- Reserved seats are deducted from availability.
- The booking expires after ten minutes.

### US-05: Pay for a reservation

As an attendee, I want to complete a mock payment so that my ticket becomes paid.

**Given** the attendee has a pending, unexpired booking

**When** the attendee submits mock payment

**Then** the booking changes to paid and a mock payment reference is recorded

**Done when**
- Only the booking owner can pay.
- Expired bookings cannot be paid.
- Real currency is never charged.
- A successful mock payment reference is returned.

### US-06: Cancel a ticket

As an attendee, I want to cancel a paid booking so that I can receive the
refund allowed by the event policy.

**Given** the attendee owns a paid booking

**When** the attendee cancels before the event

**Then** the booking is cancelled and the eligible refund is returned

**Done when**
- Cancellation is limited to paid bookings.
- More than seven days before an event receives 100%.
- Two to seven days before an event receives 50%.
- Less than two days before an event receives 0%.
- Cancelled seats are released back to inventory.

### US-07: Join a waitlist

As an attendee, I want to join a sold-out tier waitlist so that I can receive
the next available seat.

**Given** a ticket tier is sold out

**When** the attendee joins its waitlist

**Then** the attendee is added in queue position order

**Done when**
- Duplicate active waitlist entries are rejected.
- Queue positions are assigned in joining order.
- The next waiting attendee receives a fifteen-minute offer.
- Expired offers move on to the next attendee.

### US-08: Check in an attendee

As event staff, I want to scan a ticket QR code so that valid paid tickets are
checked in once.

**Given** a staff member is signed in and a ticket QR code is provided

**When** the QR code is scanned

**Then** the valid paid booking is recorded as checked in

**Done when**
- Invalid QR signatures are rejected.
- Unknown or unpaid bookings are rejected.
- Repeat scans are rejected.
- Staff can only scan tickets for events an organizer has assigned them to
  (Organizer dashboard, "Assign staff to events"); other scans return 403.
- Successful check-in records the staff member and scan time.

### US-09: Manage event bookings

As an organizer, I want to view bookings for my events so that I can monitor sales.

**Given** an organizer is signed in

**When** the organizer requests their booking list

**Then** only bookings for events owned by that organizer are returned

**Done when**
- Unauthorized roles cannot access organizer bookings.
- Booking totals and attendee details are accurate.

## Build Levels

### Level 1: Foundation

- Initialize the Node.js JavaScript project.
- Define domain errors, identifiers, booking states, inventory helpers, and
  waitlist behaviour.
- Create the event, ticket tier, and configuration data.

### Level 2: Data and Domain

- Create the SQLite schema.
- Seed published events and ticket tiers.
- Implement sorting and event lookup.
- Add password hashing and signed session tokens.

### Level 3: Application Services

- Implement signup and login.
- Implement event browsing.
- Implement booking, mock payment, cancellation, and refund behaviour.
- Implement waitlist offers and ticket check-in.

### Level 4: HTTP API

- Expose authentication, event, booking, waitlist, and organizer routes.
- Apply authentication and role checks.
- Return consistent JSON errors and status codes.
- Serve the public web interface.

### Level 5: User Interface

- Build responsive event discovery and filtering views.
- Build account screens.
- Build booking and ticket views.
- Provide clear sold-out, success, validation, and error states.

### Level 6: Verification and Delivery

- Run domain, service, API, and UI tests.
- Run the seed and demo scripts.
- Verify startup and health endpoints.
- Prepare the deployment configuration.

## What Is Done

- [x] Project scope and team roles are defined.
- [x] User stories and Given/When/Then scenarios are documented.
- [x] Ticket tiers and event data are implemented.
- [x] Domain inventory, refund, waitlist, and booking state logic is implemented.
- [x] SQLite schema and seed script are implemented.
- [x] Authentication and signed token helpers are implemented.
- [x] Event, booking, waitlist, and check-in routes are implemented.
- [x] Static event discovery and role pages are implemented.
- [x] Focused domain and utility tests are implemented.
- [x] Overselling, authentication, role, API, and duplicate QR tests are implemented.
- [x] Pending-booking expiry releases inventory and advances the waitlist.
- [x] Cancellation and waitlist-offer lifecycle are covered by database tests.
- [x] An operator CLI can assign roles to existing accounts.
- [x] GitHub Actions CI runs `npm test`.
- [x] Browser walkthrough recorded for attendee checkout, organizer bookings,
  and staff check-in; include the separately delivered WebM in the submission.
- [x] Course submission folder link was provided privately to the project
  owner; it is intentionally omitted from this public repository.
- [ ] Durable production storage is required before real booking data is used.

## Capstone Documentation

- [Complete project documentation (Microsoft Word)](docs/Group-77-Event-Ticketing-Project-Documentation-Final.docx)
- [Complete project documentation](docs/project-documentation.md)
- [Nine-class build guide](docs/builds/build.md)
- [Nine build milestones](docs/milestones.md)
- [User stories and acceptance criteria](docs/user-stories.md)
- [AI and build log](docs/ai-log.md)
- [Architecture](docs/architecture.md)
- [API summary](docs/openapi.md)
- [Cover page](docs/cover-page.md)

## Run Locally

```bash
npm install
npm run seed
npm start
```

To assign an existing account a role, run:

```bash
npm run provision-role -- attendee@example.com organizer
```

Valid roles are `attendee`, `organizer`, and `staff`. This requires access to
the database used by the running service; the hosted SQLite deployment is
ephemeral and for demonstration only.

The first account promoted to `organizer` becomes the owner of the seeded
catalog events. This ownership is retained when the catalog is seeded again.
For local development only, `npm run seed` creates `organizer@g77.local` and
`staff@g77.local` with the password `Password123`. Production seeding does not
create these demo accounts. For hosted deployments such as Render, set
`ORGANIZER_EMAIL` and `ORGANIZER_PASSWORD` (and optionally `STAFF_EMAIL` and
`STAFF_PASSWORD`) in environment variables so startup seeding provisions your
organizer and staff accounts; signed-in organizers can also create accounts,
view user data, update roles, and delete non-owner users from the Organizer
dashboard.

### Passwords and account recovery

- Signup passwords are never displayed or stored in plaintext. Use **Show** on
  the password field to check what you typed before submitting.
- Signed-in users can change their password from the **Account** link by
  entering their current password and a new password.
- Forgotten-password links are one-time and expire after one hour. Configure
  `APP_BASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`,
  `SMTP_PASSWORD`, and `SMTP_FROM` in the deployment environment before users
  request a reset. Keep SMTP credentials in Render environment variables, not
  in source control. Set `APP_BASE_URL` to the public frontend origin.
- Reset requests are rate-limited per account. The same confirmation is shown
  whether or not an email address belongs to an account.

### Security notes

- API requests are rate-limited per client address (300 per minute, and 20 per
  minute for sign-up, login and password-reset). Over the limit the API answers
  HTTP 429 with a `Retry-After` header. Override with `RATE_LIMIT_PER_MINUTE`
  and `AUTH_RATE_LIMIT_PER_MINUTE`.
- Pages are served with `Cache-Control: no-cache` so every browser tab picks up
  the latest deployment; API responses are `no-store`.
- Set `ORGANIZER_SIGNUP_CODE` and `STAFF_SIGNUP_CODE` in production; without
  them organizer and staff self-sign-up is refused.

## Live deployments

- Vercel frontend (static `public/` site, calls the Render API): https://group-77-event-ticketing.vercel.app
- Render backend: https://group-77-event-ticketing.onrender.com

Vercel serves `public/` as a static site with no build step; the Render service
serves both the API and the same pages. Connect the Render service to this
repository's `main` branch so both always run the same code.

The Render service seeds the event catalog on startup before serving requests.

The application uses mock payments and ephemeral SQLite on the free Render
service. Do not use it to process real payments or store real booking data.
