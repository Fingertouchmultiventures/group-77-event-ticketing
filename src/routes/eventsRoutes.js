import * as repo from "../repository/eventsRepo.js";

export function handleEvents(req, res, url) {
  const detailMatch = url.pathname.match(/^\/api\/events\/([^/]+)$/);
  if (req.method === "GET" && detailMatch) {
    const event = repo.getEventById(detailMatch[1]);
    if (!event) {
      res.writeHead(404, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ error: "NOT_FOUND", message: "Event was not found." }));
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(event));
  }
  const search = url.searchParams.get("search") || "";
  const city = url.searchParams.get("city") || "";
  const maxRaw = url.searchParams.get("maxPrice");
  const maxPrice = maxRaw ? Number(maxRaw) * 100 : null;
  const sort = url.searchParams.get("sort") || "soonest";
  const events = repo.listPublishedEvents({ search, city, maxPrice, sort });
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(events));
}
