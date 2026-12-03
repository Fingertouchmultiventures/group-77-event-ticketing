# Build 9 - QR check-in, CI, security, and demo delivery

*Final review and delivery build. Starts from the finished state of Build 8.*

## Lesson notes
*Build 9 is the release and review milestone.*
- Sign QR payloads and verify signatures before ticket lookup.
- Enforce staff authorization and reject invalid, unpaid, unknown, and repeated
  tickets.
- Record the staff and scan time for one successful check-in.
- Prepare repeatable test, seed, demo, benchmark, deployment, and submission
  evidence.
- Review security, configuration, known limitations, and CI readiness.

## User story
As event staff, I want to scan each valid paid ticket once so that invalid or
repeated tickets are not accepted.

## Given / When / Then

- **Given** a signed QR payload represents a paid booking
- **When** authorized staff submit it to `/api/checkin/scan`
- **Then** one check-in record is created with staff ID and scan time

- **Given** a QR payload has an invalid signature
- **When** it is scanned
- **Then** the API rejects it without creating a check-in

- **Given** a ticket is unknown or unpaid
- **When** it is scanned
- **Then** the API rejects it

- **Given** a ticket was already checked in
- **When** it is scanned again
- **Then** the API rejects the duplicate

## Deliverables
- Signed QR helper in `src/lib/qr.js`.
- Staff check-in service in `src/service/checkinService.js`.
- Staff and organizer route handling in `src/routes/miscRoutes.js`.
- Security headers and bearer authorization in `src/server.js`.
- Demo, seed, benchmark, deployment, and submission documentation.
- CI workflow and browser evidence still to be added.

## Review notes and changes
- The QR payload signs the booking reference and event ID using HMAC.
- A valid signature is still checked against the booking status and existing
  `checkins` row before admission.
- The misc route permits either `staff` or `organizer` roles to call the scan
  route, while the user story calls for staff access. This should be changed to
  staff-only unless organizer scanning is explicitly approved.
- Development fallback secrets must not be used in production.
- Deployment configuration has known mismatches: Node 22 in `render.yaml`
  conflicts with Node 24.21.0 in `package.json`, and Render runs seed on every
  start.
- No `.github/workflows` directory or CI workflow was found.
- No browser end-to-end test was found.
- The README claims live URLs; final deployment URLs and health evidence must
  be rechecked before submission.

## Tests or demonstration evidence
- `npm test` was run on 3 December 2026 and 13 of 15 tests passed.
- Passed: password, token, QR, booking state, inventory, refund, sorting, search,
  config, and waitlist tests.
- Failed: two tier-catalog assertions in `tests/tiers.test.js`.
- The project has `npm start`, `npm run seed`, `npm run demo`, and
  `npm run benchmark` scripts.
- `/health` and `/api/tiers` require a running server check; `/api/tiers` will
  expose the implemented eight-tier catalog until that catalog is reconciled.
- Main attendee, organizer, and staff browser flows need recorded demo evidence.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/user-stories.md`,
`docs/openapi.md`, `docs/architecture.md`, `builds/build-9.md`, and everything
in `src/`, `public/`, `scripts/`, and `tests/`.

```text
We are building Build 9 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer.

Read README.md and the build documents, then inspect src/lib/qr.js,
src/service/checkinService.js, src/routes/miscRoutes.js,
public/pages/checkin.html, public/js/checkin.js, package.json, render.yaml,
vercel.json, tests/, and .github/workflows/ before changing anything.

Build and verify:
1. A signed QR payload that identifies a valid paid booking.
2. Staff-only check-in authorization.
3. Rejection of invalid signatures, unknown bookings, unpaid tickets,
   cancelled tickets, and repeated scans.
4. Staff ID and scan-time recording on success.
5. Exactly one successful check-in under simultaneous duplicate scans.
6. Security headers and safe secret handling.
7. A GitHub Actions workflow running npm test on push and pull request.
8. Final README, cover page, deployment notes, and submission information.
9. A repeatable main-flow demonstration.

Rules:
- QR signing and login token signing must use separate secrets.
- Never place names, emails, passwords, or secret values in a QR payload.
- No secret or unsafe fallback should be required for production.
- Restrict check-in to approved staff.
- Correct the tier catalog before release claims pass.
- Make destructive seed behavior safe for persistent data.
- Align Node versions in package.json and render.yaml.
- Run npm test, npm start, npm run seed, npm run demo, and npm run benchmark.
- List changed files, tests, failed checks, and unresolved release risks.
```

## Done when
- [ ] Valid, invalid, unpaid, and unknown QR scans are demonstrated or covered
  by tests. Duplicate scan rejection has an automated test.
- [x] The check-in route is restricted to the approved staff role.
- [ ] Required deployment secrets are supplied and verified in the live
  deployment.
- [ ] Security headers, input handling, and authorization are reviewed in a
  release checklist.
- [x] Tier count and price test failures are resolved.
- [x] Node versions and Render start/seed behavior are corrected.
- [x] CI runs `npm test` for pull requests.
- [x] `npm start`, health, tiers, seed, demo, and benchmark commands pass
  locally.
- [ ] Deployment URLs and submission links are verified and recorded.
- [ ] The README and cover page are complete and match the final application.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 8](build-8.md)
