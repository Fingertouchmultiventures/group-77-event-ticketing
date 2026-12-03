# Build 6 - Frontend discovery

*Responsive browser build. Starts from the finished state of Build 5.*

## Lesson notes
*Build 6 of the project. Builds from the persistent API and uses plain browser
modules rather than a frontend framework.*
- Create responsive event discovery and ticket-selection screens.
- Fetch event data from the running API.
- Represent loading, empty, sold-out, validation, and error states.
- Pass event and tier selections through the browser flow.
- Keep accessible labels and controls usable at narrow and wide widths.

## User story
As an attendee, I want to browse published events and select a ticket tier and
quantity so that I can confirm the right ticket before booking.

## Given / When / Then

- **Given** published event data is available
- **When** an attendee opens the event list
- **Then** matching events are shown with their event details

- **Given** an attendee selects an event and a tier
- **When** a positive quantity is entered
- **Then** the interface carries the event, tier, quantity, and price into the
  checkout flow

- **Given** no event matches the search or filters
- **When** the result is rendered
- **Then** the interface shows an understandable empty state

- **Given** the API is unavailable
- **When** the event page requests data
- **Then** the interface shows an error state rather than a false success

## Deliverables
- Responsive event listing in `public/index.html` and `public/css/style.css`.
- Browser discovery logic in `public/js/app.js`.
- Event detail and tier selection in `public/pages/event.html` and
  `public/js/tierPicker.js`.
- Authentication, checkout, ticket, organizer, and check-in pages.
- Frontend API calls and application configuration in `public/js/config.js`.
- Loading and sold-out handling in the event and checkout pages.

## Review notes and changes
- The frontend is framework-free: it uses static HTML, CSS, and ES modules.
- Event discovery, tier selection, account pages, checkout, attendee tickets,
  organizer bookings, and staff check-in screens exist.
- Checkout currently contains browser-side mock-payment behavior and should be
  compared with the `/api/bookings/:id/pay` API flow before end-to-end
  completion is claimed.
- The team should verify that every selected event/tier identity is passed
  correctly and that no mock data or stale tier is substituted.

## Tests or demonstration evidence
- The static frontend is served by `src/server.js`.
- The tier and search unit tests pass, but there is no browser end-to-end test
  or automated narrow-viewport test in the repository.
- No repeatable Playwright or browser test evidence has been recorded yet.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/user-stories.md`,
`docs/openapi.md`, `builds/build-5.md`, `builds/build-6.md`, and everything
in `public/`.

```text
We are building Build 6 of the Group 77 Event Ticketing capstone using plain
HTML, CSS, and browser JavaScript modules. Do not add a framework or build step.

Read README.md and the API summary, then inspect public/index.html,
public/pages/, public/js/, public/css/style.css, src/server.js, and tests/
before changing anything.

Build and verify:
1. Responsive event-listing and event-detail pages.
2. Search, city, maximum-price, and sorting controls.
3. Accurate tier price, quantity, capacity, and sold-seat display.
4. Tier and quantity selection connected to checkout.
5. Loading, empty, sold-out, validation, and API-error states.
6. Accessible form labels, keyboard controls, and disabled sold-out actions.
7. A ten-minute booking countdown in checkout.
8. A fetch layer that keeps API calls out of UI event code.
9. Browser behavior against the real API, not static sample data.

Rules:
- Use textContent rather than innerHTML for untrusted data.
- Money is kobo on the API and formatted consistently in the browser.
- Quantity must be positive and cannot exceed remaining seats.
- Keep the interface usable at narrow and wide viewport widths.
- Do not claim end-to-end payment until booking and pay APIs work together.
- Run npm start and record manual browser results.
- List changed files and every requirement not verified in a browser.
```

## Done when
- [ ] Event list loads against `/api/events`.
- [ ] Search, city, price, and sort controls return the expected events.
- [ ] Event and tier details show accurate remaining seats.
- [ ] Selection carries the correct tier and quantity into checkout.
- [ ] Empty, sold-out, loading, validation, and API-error states are visible.
- [ ] The main screens are usable at narrow and wide viewport widths.
- [ ] An attendee browser flow is manually demonstrated and recorded.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 5](build-5.md) · [Build 7](build-7.md)
