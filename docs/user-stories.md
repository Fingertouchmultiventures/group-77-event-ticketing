# Product Backlog and Acceptance Criteria

## US-01 - Browse events

**As** an attendee  
**I want** to search and filter published events  
**So that** I can find a suitable event

**Given** published events exist  
**When** I enter search, city, price, or sort criteria  
**Then** the matching event list is shown

**Done**
- Search matches title or venue.
- City and maximum-price filters work.
- An empty state is shown when no event matches.

## US-02 - View tiers

**As** an attendee  
**I want** to view tier prices and remaining seats  
**So that** I can choose a ticket

**Done**
- Eight tier types are available.
- Each tier has a price and capacity.
- Sold-out tiers are identified.

## US-03 - Sign up and sign in

**As** a visitor  
**I want** to create and access an account  
**So that** I can use role-specific features

**Done**
- Required fields and password length are validated.
- Duplicate emails are rejected.
- Passwords are hashed.
- Sessions use signed bearer tokens.

## US-04 - Reserve tickets

**As** an attendee  
**I want** to hold seats for ten minutes  
**So that** I can complete mock payment

**Done**
- Quantity must be a positive integer.
- Inventory is reduced only for available seats.
- A pending booking expires after ten minutes.

## US-05 - Mock payment

**As** an attendee  
**I want** to complete mock payment  
**So that** my pending booking becomes paid

**Done**
- Only the booking owner can pay.
- Expired and already-paid states are rejected.
- No real money is charged.

## US-06 - Cancel and refund

**As** an attendee  
**I want** to cancel a paid booking  
**So that** I receive the permitted mock refund

**Done**
- More than 7 days before the event: 100%.
- 2 to 7 days before the event: 50%.
- Less than 2 days before the event: 0%.
- Cancelled seats are restored.

## US-07 - Join a waitlist

**As** an attendee  
**I want** to join a sold-out tier  
**So that** I may receive a released seat

**Done**
- Duplicate active entries are rejected.
- Queue positions follow join order.
- An offer lasts fifteen minutes.
- Expired offers advance to the next person.

## US-08 - Manage organizer bookings

**As** an organizer  
**I want** to view my event bookings  
**So that** I can monitor sales

**Done**
- Unauthenticated users are rejected.
- Non-organizers are rejected.
- Only the organizer's event bookings are returned.

## US-09 - Check in tickets

**As** staff  
**I want** to scan a signed QR payload  
**So that** valid paid tickets are admitted once

**Done**
- Invalid signatures are rejected.
- Unknown and unpaid bookings are rejected.
- Duplicate scans are rejected.
- Check-in records staff and scan time.
