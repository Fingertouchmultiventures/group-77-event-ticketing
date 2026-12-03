const grid = document.getElementById("eventsGrid");
const count = document.getElementById("count");
const empty = document.getElementById("emptyMsg");
const search = document.getElementById("search");
const city = document.getElementById("city");
const maxPrice = document.getElementById("maxPrice");
const sort = document.getElementById("sort");

function formatPrice(kobo) {
  return kobo ? `From ₦${(kobo / 100).toLocaleString("en-NG")}` : "Free entry";
}

function formatDate(value) {
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return date.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: value.length === 10 ? undefined : "short" });
}

function render(events) {
  grid.innerHTML = "";
  count.textContent = `${events.length} event${events.length === 1 ? "" : "s"}`;
  empty.hidden = events.length !== 0;
  for (const event of events) {
    const card = document.createElement("article");
    card.className = "card";
    const dateLabel = event.ends_at
      ? `${formatDate(event.starts_at)} – ${formatDate(event.ends_at)}`
      : formatDate(event.starts_at);
    card.innerHTML = `
      <img src="${event.image}" alt="${event.title}">
      <div class="card-body">
        <span class="tag">${event.category || event.description || "Event"}</span>
        <h3>${event.title}</h3>
        <p class="muted">${event.venue} • ${event.city}</p>
        <p class="muted">${dateLabel}${event.schedule ? ` · ${event.schedule}` : ""}</p>
        <div class="card-foot"><span>${formatPrice(event.from_price)}</span><span>${event.seats_left} left</span></div>
        <a class="btn btn-gold" href="/pages/event.html?id=${encodeURIComponent(event.id)}" style="margin-top:10px">Choose tickets</a>
      </div>`;
    grid.appendChild(card);
  }
}

async function load() {
  const params = new URLSearchParams({
    search: search.value,
    city: city.value,
    maxPrice: maxPrice.value,
    sort: sort.value,
  });
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/events?${params}`);
    if (!response.ok) throw new Error("API unavailable");
    render(await response.json());
  } catch {
    empty.hidden = false;
    grid.innerHTML = "";
    count.textContent = "0 events";
  }
}

[search, city, maxPrice, sort].forEach((element) => element.addEventListener("input", load));
document.getElementById("resetBtn").addEventListener("click", () => {
  search.value = "";
  city.value = "";
  maxPrice.value = "";
  sort.value = "soonest";
  load();
});
load();
