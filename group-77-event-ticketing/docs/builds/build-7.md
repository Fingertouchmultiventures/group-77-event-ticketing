# Build 7 - Login, roles, and connected app

*Authentication and authorization build. Starts from the finished state of Build 6.*

## Lesson notes
*Build 7 of the project. Builds on the frontend and server authorization
layers.*
- Hash passwords before storage.
- Issue short-lived signed bearer tokens.
- Protect routes according to attendee, organizer, and staff roles.
- Keep role assignment server-controlled and keep secrets outside source control.
- Treat frontend visibility as navigation convenience, not authorization.

## User story
As a user, I want access limited to my assigned role so that only authorized
people can use organizer and staff operations.

## Given / When / Then

- **Given** a new visitor submits valid account details
- **When** signup completes
- **Then** the password is hashed and a signed session is returned

- **Given** an attendee sends a staff-only request
- **When** server authorization is checked
- **Then** the request is rejected even if the UI or browser is bypassed

- **Given** duplicate email signup or invalid credentials
- **When** the auth route processes the request
- **Then** no duplicate account or authenticated session is created

## Deliverables
- Signup and login pages in `public/pages/auth.html`.
- Password hashing and HMAC bearer tokens in `src/lib/auth.js`.
- Signup and login service and routes in `src/service/authService.js` and
  `src/routes/authRoutes.js`.
- Server role checks for waitlist, check-in, and organizer operations.
- Connected attendee, organizer, and staff browser pages.

## Review notes and changes
- Passwords use `scrypt` with a random salt and are not stored in plain text.
- Tokens expire after 24 hours and are checked for a valid HMAC signature.
- Protected booking and check-in routes reject missing or invalid bearer tokens.
- The organizer endpoint only selects bookings belonging to the authenticated
  organizer ID.
- **Security gap:** `authService.signup()` currently accepts `role` from the
  request and permits organizer or staff signup. This role assignment must be
  server-controlled before untrusted use.
- Development secret fallbacks are not a safe deployment configuration.
  Production startup should require secret environment variables.

## Tests or demonstration evidence
- `tests/auth.test.js` covers password hashing and signed tokens.
- Password, duplicate email, login, and role behavior are implemented in
  `src/service/authService.js`, but the suite must include server-level
  unauthorized and forbidden cases for every protected route.
- No browser end-to-end authentication or role test is currently present.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/user-stories.md`,
`docs/openapi.md`, `builds/build-6.md`, `builds/build-7.md`, and everything
in `src/` and `public/`.

```text
We are building Build 7 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer.

Read README.md and docs/openapi.md, then inspect src/lib/auth.js,
src/service/authService.js, src/routes/, src/server.js, public/pages/,
public/js/auth.js, public/js/config.js, and tests/auth.test.js.

Build and verify:
1. Signup validation and duplicate-email rejection.
2. Passwords of at least eight characters hashed with scrypt and random salts.
3. Signed, expiring bearer tokens from an environment-provided secret.
4. Attendee, organizer, and staff authorization on the server.
5. Organizer data restricted to owned events.
6. Attendee booking data restricted to the authenticated attendee.
7. Login, signup, my-tickets, organizer, and staff pages.
8. Fetch calls that send Authorization: Bearer <token>.
9. Loading, validation, unauthorized, forbidden, and error states.

Rules:
- Never store or return plain-text passwords.
- Never permit the browser to assign organizer or staff privilege.
- Use an approved server-controlled privileged-role process.
- Missing and invalid tokens return 401; insufficient roles return 403.
- Production must require secrets through environment variables.
- Do not implement authorization only in the frontend.
- Run npm test and test login, bad tokens, wrong roles, and cross-user access.
- List changed files and every security assumption that remains.
```

## Done when
- [x] Duplicate emails are rejected.
- [x] Passwords are at least eight characters and stored only as secure hashes.
- [ ] Bearer tokens are signed, expire, and reject tampering in tests.
- [ ] Missing authentication returns 401 in an API test.
- [x] Organizer and staff roles return 403 to unauthorized users.
- [x] Attendees cannot self-select organizer or staff privileges.
- [ ] Role assignment is server-controlled and production secrets are
  configured outside source; deployment configuration still needs live review.
- [x] Authentication and role tests pass.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 6](build-6.md) · [Build 8](build-8.md)
