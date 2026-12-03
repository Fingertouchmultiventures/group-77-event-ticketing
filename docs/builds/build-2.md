# Build 2 - Search, sorting, and first tests

*Search and testing build. Starts from the finished state of Build 1.*

## Lesson notes
*Build 2 of the project. Starts from the finished state of Build 1.*
- Implement event search across title, venue, and city.
- Apply city and maximum-price filters.
- Implement deterministic sorting by date, lowest price, and available seats.
- Use a stable merge sort implementation.
- Add unit tests and a lookup benchmark.

## User story
As an attendee, I want to search and filter events so that I can find events
that suit my location and budget.

## Given / When / Then
- **Given** events exist with different titles, venues, and cities
- **When** an attendee enters a search term
- **Then** only events whose title or venue match are returned

- **Given** matching events have different prices
- **When** lowest-price sorting is selected
- **Then** the events are ordered from lowest to highest

- **Given** no event matches search or filter criteria
- **When** the search runs
- **Then** an empty result is returned

- **Given** two records have the same sort value
- **When** merge sort runs
- **Then** their original relative order is preserved

## Deliverables
- Event search by title, venue, or city.
- City and price filters, plus date, price, and availability sorting.
- Stable merge sort and price/date/seat comparators.
- Unit tests for search, sorting, domain inventory, states, and waitlist rules.
- A benchmark comparing direct array lookup with `Map.get`.

## Review notes and changes
- Search in `src/lib/sort.js` combines title, venue, and city into searchable
  text and is case-insensitive.
- The repository adds SQL city and maximum-price filtering and sorted result
  queries in `src/repository/eventsRepo.js`.
- `mergeSort()` is stable because equal comparator results return left-item
  precedence.
- SQLite seed and password/TOKEN behavior are persistence and service concerns;
  they are covered as implemented work in Builds 3–5 rather than this search
  milestone.

## AI prompt

Give your AI tool these files first: `README.md`, `docs/user-stories.md`,
`builds/build-1.md`, `builds/build-2.md`, and everything in `src/domain/`.

```text
We are building Build 2 of the Group 77 Event Ticketing capstone in plain
JavaScript using ES modules and Node.js 24.21.0 or newer. No third-party
packages are allowed.

Read README.md, docs/user-stories.md, and builds/build-2.md. Then inspect
src/domain/, src/lib/sort.js, src/repository/eventsRepo.js, tests/, and
scripts/benchmark-lookup.js. Do not change working domain rules.

Build and verify:
1. Search by event title, venue, and city.
2. City and maximum-price filtering.
3. Stable sorting by date, lowest price, and available seats.
4. A merge sort written by hand, not Array.prototype.sort.
5. Deterministic tie handling that does not mutate the input array.
6. Empty-result behavior.
7. Unit tests for search, filtering, sorting, stable ordering, and boundaries.
8. scripts/benchmark-lookup.js, comparing Array.find with Map.get.
9. An "test" script in package.json if one is missing.

Rules:
- Money remains whole kobo.
- Search and filter functions must not mutate the original event list.
- Preserve existing domain behavior.
- Run npm test and npm run benchmark.
- When finished, list every file changed and any rule that was uncertain.
```

## Tests or demonstration evidence
- `npm test` covers search and stable merge-sort behavior.
- `npm run benchmark` must be rerun and the output recorded for the final
  submission.
- Tier catalog assertions are in a later milestone and currently fail because
  the catalog and test disagree.

## Done when
- [x] Search matches title, venue, and city.
- [x] City and maximum-price filters work.
- [x] Date, lowest-price, and available-seat sorting produce deterministic
  results.
- [x] Equal sort values retain original order.
- [x] No matching events return an empty result.
- [x] Unit tests pass for search and sorting.
- [x] The lookup benchmark runs successfully.

The Definition of done in [user-stories.md](../docs/user-stories.md) applies.

[All milestones](../docs/milestones.md) · [Build 1](build-1.md) · [Build 3](build-3.md)