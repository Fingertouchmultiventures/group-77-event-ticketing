# API Summary

## Public endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Server health |
| GET | `/api/tiers` | List eight ticket types and their pricing rules |
| GET | `/api/config` | Application configuration |
| GET | `/api/events-data` | Seed event data |
| GET | `/api/events` | Search published events |
| GET | `/api/events/:id` | View event details and event-specific ticket prices |
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Create signed session |

## Authenticated attendee endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/bookings` | Reserve seats |
| POST | `/api/bookings/:id/pay` | Pay mock booking |
| POST | `/api/bookings/:id/cancel` | Cancel paid booking |
| GET | `/api/my/tickets` | List attendee bookings |
| POST | `/api/waitlist` | Join a tier waitlist |
| POST | `/api/waitlist/:entryId/accept` | Accept an active waitlist offer |

## Staff and organizer endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/checkin/scan` | Check in a valid paid ticket |
| GET | `/api/organizer/bookings` | View organizer-owned bookings |

Authenticated requests use `Authorization: Bearer <token>`.

Ticket prices are stored per event. General tickets use the event starting
price, Regular tickets use the standard-entry multiplier, and table packages
are priced by the event starting price multiplied by table size.
