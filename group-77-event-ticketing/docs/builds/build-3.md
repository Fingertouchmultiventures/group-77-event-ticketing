# Build 3 - Architecture and booking state

*Architecture and server build. Starts from the finished state of Build 2.*

## Lesson notes
*Build 3 of the project. Starts from the finished state of Build 2.*
- Separate HTTP routes, application services, repositories, and domain rules.
- Define request and response structure.
- Implement the SQLite-backed event, booking, auth, and waitlist repositories
  and services.
- Define booking state and server startup behavior.
- Serve static browser files.

## User story
As a developer or operator, I want the application flow to be separated into
clear layers and to expose a health endpoint that confirms server startup.

## Given / When / Then
- **Given** the attendee is signed in and enough seats remain
- **When** the attendee reserves a positive quantity of a ticket tier
- **Then** the route calls the booking service, which creates a ten-minute
  pending booking through the repository

- **Given** the server has started
- **When** a client requests `/health`
- **Then** the server returns a successful JSON response

- **Given** a request targets an unknown API route
- **When** the server handles it
- **Then** it should return a JSON not-found response rather than serving the
  frontend index page

## Deliverables
- A small Node.js HTTP server and static-file serving.
- Documented browser-to-route-to-service-to-repository-to-SQLite flow.
- `src/routes/`, `src/service/`, `src/repository/`, and `src/domain/` layers.
- SQLite initialization and repository operations.
- Booking state rules and health endpoint.

## Review notes and changes
- `src/server.js` initializes the database and dispatches to route handlers.
- Route handlers validate HTTP context and errors, while services own
  application operations and repositories own SQL.
- Domain modules remain independent of HTTP and persistence.
- The current static fallback at `src/server.js` serves `public/index.html` for
  every missing file. This also affects unknown API paths if no route has
  already matched. Unknown API routes should be checked before the SPA/static
  fallback and return 404 JSON.
- The server currently has no malformed-JSON-specific response: it converts
  malformed JSON to an empty body and lets route validation determine the
  response.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/architecture.md`,
`docs/user-stories.md`, `builds/build-2.md`, `builds/build-3.md`, and
everything in `src/domain/`.

```text
We are building Build 3 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer. Use only built-in
Node.js modules.

Read the files above and inspect src/server.js, src/routes/, src/service/,
src/repository/, src/lib/db.js, public/, and tests/ before changing anything.
Do not change working booking or domain behavior.

Build and verify:
1. Browser -> route -> service -> repository -> SQLite data flow.
2. Route handlers that handle HTTP context and response mapping.
3. Services that contain application operations and call repositories.
4. Repositories that contain SQL and parameterized database operations.
5. Explicit pending, paid, cancelled, and expired booking states.
6. GET /health with a successful JSON response.
7. JSON 404 responses for unknown API paths.
8. JSON 400 responses for malformed JSON and invalid fields.
9. Static files served only from public/.

Rules:
- Core inventory and state rules must remain in the domain or service layer,
  never in route handlers.
- Never expose stack traces or raw database errors.
- Do not add outside packages.
- Start the server and test /health and unknown-route behavior.
- List every file changed and any behavior not verified.
```

## Tests or demonstration evidence
- Architecture is documented in `docs/architecture.md`.
- The `/health` route exists in `src/server.js`.
- `/api/events`, auth, booking, waitlist, check-in, and organizer handlers exist.
- A repeatable startup and unknown-route check is still required.

## Done when
- [x] HTTP routes call services rather than duplicating domain rules.
- [x] Services call repositories rather than embedding HTTP behavior.
- [x] The architecture document matches the code.
- [x] `/health` returns an HTTP success and JSON body.
- [x] Unknown API routes return 404 JSON.
- [ ] Static pages are served without exposing files outside `public/` (needs
  a path traversal regression test).
- [x] Booking state transitions are covered by tests.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 2](build-2.md) · [Build 4](build-4.md)