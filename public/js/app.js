import { clearSession, dashboardForRole, syncSession } from "./session.js";

const grid = document.getElementById("eventsGrid");
const count = document.getElementById("count");
const empty = document.getElementById("emptyMsg");
const search = document.getElementById("search");
const city = document.getElementById("city");
const maxPrice = document.getElementById("maxPrice");
const sort = document.getElementById("sort");
const headerActions = document.getElementById("headerActions");

async function renderHeaderSession() {
  if (!headerActions) return;
  const session = await syncSession();
  if (!session) return;
  const dest = dashboardForRole(session.user.role);
  const dashboardLink = document.createElement("a");
  dashboardLink.className = "btn btn-outline";
  dashboardLink.href = dest.href;
  dashboardLink.textContent = dest.label;

  const accountLink = document.createElement("a");
  accountLink.className = "btn btn-outline";
  accountLink.href = "/pages/account.html";
  accountLink.textContent = "Account";

  const logoutBtn = document.createElement("button");
  logoutBtn.className = "btn btn-gold";
  logoutBtn.type = "button";
  logoutBtn.textContent = "Logout";
  logoutBtn.addEventListener("click", () => {
    clearSession();
    location.reload();
  });

  headerActions.replaceChildren(dashboardLink, accountLink, logoutBtn);
}
renderHeaderSession();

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
    const image = document.createElement("img");
    image.src = event.image;
    image.alt = event.title;

    const body = document.createElement("div");
    body.className = "card-body";

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = event.category || event.description || "Event";

    const title = document.createElement("h3");
    title.textContent = event.title;

    const venue = document.createElement("p");
    venue.className = "muted";
    venue.textContent = `${event.venue} • ${event.city}`;

    const schedule = document.createElement("p");
    schedule.className = "muted";
    schedule.textContent = `${dateLabel}${event.schedule ? ` · ${event.schedule}` : ""}`;

    const footer = document.createElement("div");
    footer.className = "card-foot";
    const price = document.createElement("span");
    price.textContent = formatPrice(event.from_price);
    const seats = document.createElement("span");
    seats.textContent = `${event.seats_left} left`;
    footer.append(price, seats);

    const link = document.createElement("a");
    link.className = "btn btn-gold";
    link.href = `/pages/event.html?id=${encodeURIComponent(event.id)}`;
    link.style.marginTop = "10px";
    link.textContent = "Choose tickets";

    body.append(tag, title, venue, schedule, footer, link);
    card.append(image, body);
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
