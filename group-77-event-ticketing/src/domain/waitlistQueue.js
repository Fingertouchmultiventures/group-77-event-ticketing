export function createQueue() {
  return [];
}

export function joinQueue(queue, userId) {
  if (queue.find((entry) => entry.userId === userId && entry.status === "waiting")) {
    throw new Error("ALREADY_IN_WAITLIST");
  }
  const entry = { userId, status: "waiting", joinedAt: Date.now(), position: queue.length + 1 };
  queue.push(entry);
  return entry;
}

export function nextToOffer(queue) {
  return queue.find((entry) => entry.status === "waiting") || null;
}

export function offerTo(queue, userId, minutes = 15) {
  const entry = queue.find((item) => item.userId === userId && item.status === "waiting");
  if (!entry) return null;
  entry.status = "offered";
  entry.offeredUntil = Date.now() + minutes * 60 * 1000;
  return entry;
}

export function expireOffer(queue, userId) {
  const entry = queue.find((item) => item.userId === userId && item.status === "offered");
  if (!entry) return null;
  entry.status = "expired";
  let position = 1;
  for (const item of queue) {
    if (item.status === "waiting") item.position = position++;
  }
  return nextToOffer(queue);
}
