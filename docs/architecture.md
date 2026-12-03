# Architecture

The application uses a small Node.js HTTP server, SQLite persistence, domain
modules, repositories, services, route handlers, and static frontend pages.

## Flow

Browser -> HTTP route -> service -> repository -> SQLite

## Roles

- Attendee: discovers events, reserves and pays for tickets, joins waitlists.
- Organizer: views bookings for owned events.
- Staff: scans signed ticket payloads and records check-in.
