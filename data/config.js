export const config = {
  group: "Group 77",
  appName: "Group 77 Event Ticketing",
  currency: "NGN",
  moneyUnit: "kobo",
  holdMinutes: 10,
  waitlistOfferMinutes: 15,
  refundPolicy: [
    { minDays: 8, percent: 100, label: "More than 7 days = 100%" },
    { minDays: 2, percent: 50, label: "2 to 7 days = 50%" },
    { minDays: 0, percent: 0, label: "Less than 2 days = 0%" },
  ],
  cities: ["Lagos", "Abuja", "Ibadan", "Online"],
  roles: ["attendee", "organizer", "staff"],
  team: [
    { name: "Ademola Kehinde Matthew", github: "fingertouchmultiverse", email: "princeademoladebayo@gmail.com", role: "Group Leader / Coordination + Docs + Backend" },
    { name: "Adesanmi Dorcas Taiwo", github: "spectredev25-star", role: "Collaborator / Frontend + Backend" },
  ],
  payments: { mode: "mock", realMoney: false, note: "No real money moves" },
  colors: { navy: "#0B1B3A", gold: "#F5B301" },
};
