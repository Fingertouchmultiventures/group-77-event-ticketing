const box = document.getElementById("tierBox");
const total = document.getElementById("tierTotal");
const quantity = document.getElementById("tierQty");
let selected = null;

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
    render(event.tiers || []);
  } catch {
    box.textContent = "Could not load ticket tiers. Please try again.";
  }
}

function render(tiers) {
  box.innerHTML = "";
  for (const tier of tiers) {
    const button = document.createElement("button");
    button.type = "button";
    button.style.cssText = "text-align:left;background:#fff;border:2px solid #eaecf0;border-radius:12px;padding:12px;cursor:pointer;width:100%;margin-bottom:8px";
    button.innerHTML = `<strong>${tier.name}</strong> — ₦${(tier.price_kobo / 100).toLocaleString("en-NG")}<br><small>${tier.capacity - tier.sold} of ${tier.capacity} seats left</small>`;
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
