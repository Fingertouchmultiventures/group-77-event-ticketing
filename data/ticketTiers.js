export const ticketTiers = [
  {
    id: "tier-sapphire",
    name: "Sapphire",
    slug: "sapphire",
    description: "Premium table package for 12 guests.",
    capacity: 5,
    seatsPerUnit: 12,
    color: "#0F52BA",
    perks: ["Reserved table for 12", "Priority entry"],
  },
  {
    id: "tier-emerald",
    name: "Emerald",
    slug: "emerald",
    description: "Premium table package for 10 guests.",
    capacity: 8,
    seatsPerUnit: 10,
    color: "#009A6C",
    perks: ["Reserved table for 10", "Priority entry"],
  },
  {
    id: "tier-table-6",
    name: "Table for 6",
    slug: "table-6",
    description: "One full table for 6 guests.",
    capacity: 12,
    seatsPerUnit: 6,
    color: "#7C3AED",
    perks: ["Reserved table for 6"],
  },
  {
    id: "tier-table-4",
    name: "Table for 4",
    slug: "table-4",
    description: "One full table for 4 guests.",
    capacity: 15,
    seatsPerUnit: 4,
    color: "#7C3AED",
    perks: ["Reserved table for 4"],
  },
  {
    id: "tier-table-2",
    name: "Table for 2",
    slug: "table-2",
    description: "One full table for 2 guests.",
    capacity: 20,
    seatsPerUnit: 2,
    color: "#7C3AED",
    perks: ["Reserved table for 2"],
  },
  {
    id: "tier-vip",
    name: "VIP",
    slug: "vip",
    description: "VIP table package for 8 guests.",
    capacity: 10,
    seatsPerUnit: 8,
    color: "#F5B301",
    perks: ["Reserved table for 8", "Priority entry"],
  },
  {
    id: "tier-regular",
    name: "Regular",
    slug: "regular",
    description: "Standard admission after the early-entry allocation.",
    capacity: 100,
    priceMultiplier: 1.25,
    color: "#101828",
    perks: ["Standard entry"],
  },
  {
    id: "tier-general",
    name: "General",
    slug: "general",
    description: "Early-entry single ticket.",
    capacity: 100,
    priceMultiplier: 1,
    color: "#101828",
    perks: ["Early entry"],
  },
];

export function getEventTierPriceKobo(event, tier) {
  if (!Number.isSafeInteger(event.basePriceKobo) || event.basePriceKobo < 0) {
    throw new RangeError(`Event ${event.id} must define a non-negative base price in kobo`);
  }
  const multiplier = tier.seatsPerUnit ?? tier.priceMultiplier ?? 1;
  return Math.round(event.basePriceKobo * multiplier);
}

export function getTierBySlug(slug) {
  return ticketTiers.find((tier) => tier.slug === slug) || null;
}
