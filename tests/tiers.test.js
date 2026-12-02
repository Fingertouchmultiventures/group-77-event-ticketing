import test from "node:test";
import assert from "node:assert/strict";
import { ticketTiers } from "../data/ticketTiers.js";
import { config } from "../data/config.js";

test("11 tiers exist", () => {
  assert.equal(ticketTiers.length, 11);
  for (const name of ["Sapphire", "Emerald", "Table for 10", "Table for 8", "Table for 6", "Table for 4", "Table for 2", "VIP", "Regular", "Common", "General"]) {
    assert.ok(ticketTiers.some((tier) => tier.name === name));
  }
});

test("tier prices follow the configured order", () => {
  const byName = (name) => ticketTiers.find((tier) => tier.name === name);
  assert.ok(byName("Sapphire").priceKobo > byName("Emerald").priceKobo);
  assert.ok(byName("Emerald").priceKobo > byName("VIP").priceKobo);
  assert.ok(byName("VIP").priceKobo > byName("Regular").priceKobo);
  assert.equal(byName("Regular").priceKobo, 400000);
  assert.equal(byName("Table for 10").priceKobo, 8000000);
});

test("config team", () => {
  assert.equal(config.holdMinutes, 10);
  assert.equal(config.team.length, 2);
  assert.equal(config.team[0].github, "fingertouchmutiverse");
  assert.equal(config.team[1].github, "spectredev25-star");
});
