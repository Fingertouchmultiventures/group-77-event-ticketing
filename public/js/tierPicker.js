const box = document.getElementById("tierBox");
const total = document.getElementById("tierTotal");
const quantity = document.getElementById("tierQty");
const eventTitle = document.getElementById("eventTitle");
const eventMeta = document.getElementById("eventMeta");
const eventOrganizer = document.getElementById("eventOrganizer");
const eventSchedule = document.getElementById("eventSchedule");
const eventDescription = document.getElementById("eventDescription");
let selected = null;

function formatDate(value) {
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return date.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: value.length === 10 ? undefined : "short" });
}

async function load() {
  const eventId = new URLSearchParams(location.search).get("id");
  if (!eventId) {
    box.textContent = "Select an event from the event list first.";
    return;
  }
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/events/${encodeURIComponent(eventId)}`);
    if (!response.ok) throw new Error("Event unavailable");
    const event = await response.json();
    eventTitle.textContent = event.title;
    eventMeta.textContent = `${event.category || "Event"} · ${event.venue} · ${event.city}`;
    eventMeta.textContent += event.ends_at ? ` · ${formatDate(event.starts_at)} – ${formatDate(event.ends_at)}` : ` · ${formatDate(event.starts_at)}`;
    eventOrganizer.textContent = `Organizer: ${event.organizer_name || "Ademola Kehinde Matthew"}`;
    eventSchedule.textContent = event.schedule || "";
    eventDescription.textContent = event.description || "";
    render(event.tiers || []);
  } catch {
    eventTitle.textContent = "Event unavailable";
    box.textContent = "Could not load ticket tiers. Please try again.";
  }
}

function render(tiers) {
  box.innerHTML = "";
  for (const tier of tiers) {
    const button = document.createElement("button");
    button.type = "button";
    button.style.cssText = "text-align:left;background:#fff;border:2px solid #eaecf0;border-radius:12px;padding:12px;cursor:pointer;width:100%;margin-bottom:8px";
    const name = document.createElement("strong");
    name.textContent = tier.name;
    const price = document.createElement("span");
    price.textContent = ` — ${tier.price_kobo ? `₦${(tier.price_kobo / 100).toLocaleString("en-NG")}` : "Free"}`;
    const description = document.createElement("small");
    description.textContent = tier.description || "";
    const availability = document.createElement("small");
    const unitsLeft = tier.capacity - tier.sold;
    availability.textContent = tier.seats_per_unit > 1
      ? `${unitsLeft} tables left · ${tier.seats_per_unit} seats per table`
      : `${unitsLeft} tickets left`;
    button.append(name, price, document.createElement("br"), description, document.createElement("br"), availability);
    button.addEventListener("click", () => {
      selected = tier;
      document.querySelectorAll("#tierBox button").forEach((item) => item.style.borderColor = "#eaecf0");
      button.style.borderColor = "#F5B301";
      updateTotal();
      localStorage.setItem("g77_selected_tier", JSON.stringify({ id: tier.id, name: tier.name, priceKobo: tier.price_kobo, qty: Number(quantity.value) }));
    });
    box.appendChild(button);
  }
}

function updateTotal() {
  if (!selected) return;
  const qty = Number(quantity.value) || 1;
  total.textContent = `Total: ₦${(selected.price_kobo * qty / 100).toLocaleString("en-NG")} for ${qty} × ${selected.name}`;
  localStorage.setItem("g77_selected_tier", JSON.stringify({ id: selected.id, name: selected.name, priceKobo: selected.price_kobo, qty }));
}

quantity.addEventListener("input", updateTotal);
load();
