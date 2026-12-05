import { leftAfter, refundFor } from "../src/domain/inventory.js";
import { createQueue, joinQueue, nextToOffer, offerTo } from "../src/domain/waitlistQueue.js";
import { ticketTiers } from "../data/ticketTiers.js";

console.log("--- Group 77 Demo ---");
console.log("Seats left after Ada books 2 of 10:", leftAfter(10, 0, 2));
try {
  leftAfter(1, 1, 1);
} catch (error) {
  console.log("Bayo tries last seat when sold out:", error.code);
}
const queue = createQueue();
joinQueue(queue, "ada");
joinQueue(queue, "bayo");
console.log("Next to offer:", nextToOffer(queue).userId);
console.log("Offer to ada:", offerTo(queue, "ada").status);
console.log("Refund if 10 days away:", refundFor(500000, 10));
console.log("Refund if 2 days away:", refundFor(500000, 2));
console.log("Tiers loaded:", ticketTiers.length);
console.log("Demo passed.");
