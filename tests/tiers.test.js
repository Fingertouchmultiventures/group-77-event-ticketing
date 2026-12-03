import test from "node:test";
import assert from "node:assert/strict";
import { ticketTiers } from "../data/ticketTiers.js";
import { config } from "../data/config.js";
import { eventsData } from "../data/events.js";

test("8 tiers exist", () => {
  assert.equal(ticketTiers.length, 8);
  for (const name of ["Sapphire", "Emerald", "Table for 6", "Table for 4", "Table for 2", "VIP", "Regular", "General"]) {
    assert.ok(ticketTiers.some((tier) => tier.name === name));
  }
});

test("tier prices follow the configured order", () => {
  const byName = (name) => ticketTiers.find((tier) => tier.name === name);
  assert.ok(byName("Sapphire").priceKobo > byName("Emerald").priceKobo);
  assert.ok(byName("Emerald").priceKobo > byName("VIP").priceKobo);
  assert.ok(byName("VIP").priceKobo > byName("Regular").priceKobo);
  assert.equal(byName("Regular").priceKobo, 400000);
  assert.equal(byName("Table for 6").priceKobo, 5000000);
});

test("config team", () => {
  assert.equal(config.holdMinutes, 10);
  assert.equal(config.team.length, 2);
  assert.equal(config.team[0].github, "fingertouchmultiverse");
  assert.equal(config.team[1].github, "spectredev25-star");
});

test("every event references an existing tier", () => {
  const tierIds = new Set(ticketTiers.map((tier) => tier.id));
  for (const event of eventsData) {
    for (const tierId of event.tierIds) {
      assert.ok(tierIds.has(tierId), `${event.id} references missing tier ${tierId}`);
    }
  }
});
