import test from "node:test";
import assert from "node:assert/strict";
import { ticketTiers, getEventTierPriceKobo } from "../data/ticketTiers.js";
import { config } from "../data/config.js";
import { eventsData } from "../data/events.js";

test("the 8 ticket types cover individual entry and table sizes through 12", () => {
  assert.equal(ticketTiers.length, 8);
  for (const name of ["Sapphire", "Emerald", "Table for 6", "Table for 4", "Table for 2", "VIP", "Regular", "General"]) {
    assert.ok(ticketTiers.some((tier) => tier.name === name));
  }
  const seatsByName = Object.fromEntries(ticketTiers.map((tier) => [tier.name, tier.seatsPerUnit || 1]));
  assert.deepEqual(seatsByName, {
    Sapphire: 12,
    Emerald: 10,
    "Table for 6": 6,
    "Table for 4": 4,
    "Table for 2": 2,
    VIP: 8,
    Regular: 1,
    General: 1,
  });
});

test("event prices use the configured per-person price and table seat count", () => {
  const tierByName = (name) => ticketTiers.find((tier) => tier.name === name);
  const asoOke = eventsData.find((event) => event.id === "evt-aso-oke-fest");
  assert.equal(getEventTierPriceKobo(asoOke, tierByName("General")), 500000);
  assert.equal(getEventTierPriceKobo(asoOke, tierByName("Regular")), 625000);
  assert.equal(getEventTierPriceKobo(asoOke, tierByName("Table for 4")), 2000000);
  assert.equal(getEventTierPriceKobo(asoOke, tierByName("Sapphire")), 6000000);
  const expectedGeneralPrices = new Map([
    ["evt-aso-oke-fest", 500000],
    ["evt-magic-of-christmas", 1200000],
    ["evt-experience-kvng-bbq", 600000],
    ["evt-johnny-drille", 400000],
    ["evt-water-stage-play", 300000],
    ["evt-music-rave-dele-omo-woli", 200000],
    ["evt-dsa-2-cohort-checkpoints", 0],
  ]);
  for (const event of eventsData) {
    assert.equal(event.basePriceKobo, expectedGeneralPrices.get(event.id));
    assert.equal(getEventTierPriceKobo(event, tierByName("General")), event.basePriceKobo);
  }
});

test("every table price is capped at its per-seat total", () => {
  const tables = ticketTiers.filter((tier) => tier.seatsPerUnit > 1);
  for (const event of eventsData) {
    for (const tierId of event.tierIds) {
      const tier = ticketTiers.find((candidate) => candidate.id === tierId);
      if (tier.seatsPerUnit > 1) {
        assert.ok(
          getEventTierPriceKobo(event, tier) <= event.basePriceKobo * tier.seatsPerUnit,
          `${event.title}: ${tier.name} exceeds its per-seat cap`,
        );
      }
    }
  }
  assert.equal(tables.length, 6);
});

test("config team", () => {
  assert.equal(config.holdMinutes, 10);
  assert.equal(config.team.length, 2);
  assert.equal(config.team[0].github, "fingertouchmultiverse");
  assert.equal(config.team[1].github, "spectredev25-star");
});

test("every event has the named organizer and references existing tiers", () => {
  const tierIds = new Set(ticketTiers.map((tier) => tier.id));
  assert.equal(eventsData.length, 7);
  for (const event of eventsData) {
    assert.equal(event.organizerName, "Ademola Kehinde Matthew");
    for (const tierId of event.tierIds) {
      assert.ok(tierIds.has(tierId), `${event.id} references missing tier ${tierId}`);
    }
  }
});

test("the provided event images map to the matching events", () => {
  const imageByEventId = Object.fromEntries(eventsData.map((event) => [event.id, event.image]));
  assert.equal(imageByEventId["evt-aso-oke-fest"], "/images/aso-oke-fest.png");
  assert.equal(imageByEventId["evt-water-stage-play"], "/images/water-stage-play.png");
  assert.equal(imageByEventId["evt-magic-of-christmas"], "/images/magic-of-christmas.png");
  assert.equal(imageByEventId["evt-music-rave-dele-omo-woli"], "/images/music-rave-dele-omo-woli.png");
});
