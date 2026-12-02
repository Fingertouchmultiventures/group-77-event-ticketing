export const ticketTiers = [
  { id: "tier-sapphire", name: "Sapphire", slug: "sapphire", description: "Premium front-row, priority entry, welcome drink.", priceKobo: 2500000, priceNaira: "₦25,000", capacity: 20, color: "#0F52BA", perks: ["Front row", "Priority entry", "Welcome drink"] },
  { id: "tier-emerald", name: "Emerald", slug: "emerald", description: "Premium mid-section, great view, goodie bag.", priceKobo: 1500000, priceNaira: "₦15,000", capacity: 30, color: "#009A6C", perks: ["Premium view", "Fast entry", "Goodie bag"] },
  { id: "tier-table-10", name: "Table for 10", slug: "table-10", description: "One full table for 10 guests.", priceKobo: 8000000, priceNaira: "₦80,000", capacity: 10, seatsPerUnit: 10, color: "#7C3AED", perks: ["Reserved table for 10"] },
  { id: "tier-table-8", name: "Table for 8", slug: "table-8", description: "One full table for 8 guests.", priceKobo: 6500000, priceNaira: "₦65,000", capacity: 10, seatsPerUnit: 8, color: "#7C3AED", perks: ["Reserved table for 8"] },
  { id: "tier-table-6", name: "Table for 6", slug: "table-6", description: "One full table for 6 guests.", priceKobo: 5000000, priceNaira: "₦50,000", capacity: 12, seatsPerUnit: 6, color: "#7C3AED", perks: ["Reserved table for 6"] },
  { id: "tier-table-4", name: "Table for 4", slug: "table-4", description: "One full table for 4 guests.", priceKobo: 3500000, priceNaira: "₦35,000", capacity: 15, seatsPerUnit: 4, color: "#7C3AED", perks: ["Reserved table for 4"] },
  { id: "tier-table-2", name: "Table for 2", slug: "table-2", description: "Intimate table for 2.", priceKobo: 2000000, priceNaira: "₦20,000", capacity: 15, seatsPerUnit: 2, color: "#7C3AED", perks: ["Reserved table for 2"] },
  { id: "tier-vip", name: "VIP", slug: "vip", description: "VIP single seat, priority entry.", priceKobo: 1000000, priceNaira: "₦10,000", capacity: 40, color: "#F5B301", perks: ["Priority entry", "VIP area"] },
  { id: "tier-regular", name: "Regular", slug: "regular", description: "Standard single seat.", priceKobo: 400000, priceNaira: "₦4,000", capacity: 100, color: "#101828", perks: ["General entry"], aliases: ["Common", "General"] },
  { id: "tier-common", name: "Common", slug: "common", description: "Standard single seat.", priceKobo: 400000, priceNaira: "₦4,000", capacity: 100, color: "#101828", perks: ["General entry"], aliases: ["Regular", "General"] },
  { id: "tier-general", name: "General", slug: "general", description: "Standard single seat.", priceKobo: 400000, priceNaira: "₦4,000", capacity: 100, color: "#101828", perks: ["General entry"], aliases: ["Regular", "Common"] },
];

export function getTierBySlug(slug) {
  return ticketTiers.find((tier) => tier.slug === slug) || null;
}
