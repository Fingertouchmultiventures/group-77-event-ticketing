const box = document.getElementById("tierBox");
const total = document.getElementById("tierTotal");
const quantity = document.getElementById("tierQty");
let selected = null;

async function load() {
  const response = await fetch(`${window.G77_API_BASE}/api/tiers`);
  if (!response.ok) return;
  render(await response.json());
}

function render(tiers) {
  box.innerHTML = "";
  for (const tier of tiers) {
    const button = document.createElement("button");
    button.type = "button";
    button.style.cssText = "text-align:left;background:#fff;border:2px solid #eaecf0;border-radius:12px;padding:12px;cursor:pointer;width:100%;margin-bottom:8px";
    button.innerHTML = `<strong>${tier.name}</strong> — ${tier.priceNaira}<br><small>${tier.description}</small>`;
    button.addEventListener("click", () => {
      selected = tier;
      document.querySelectorAll("#tierBox button").forEach((item) => item.style.borderColor = "#eaecf0");
      button.style.borderColor = "#F5B301";
      updateTotal();
      localStorage.setItem("g77_selected_tier", JSON.stringify({ slug: tier.slug, name: tier.name, priceKobo: tier.priceKobo, qty: Number(quantity.value) }));
    });
    box.appendChild(button);
  }
}

function updateTotal() {
  if (!selected) return;
  const qty = Number(quantity.value) || 1;
  total.textContent = `Total: ₦${(selected.priceKobo * qty / 100).toLocaleString("en-NG")} for ${qty} × ${selected.name}`;
  localStorage.setItem("g77_selected_tier", JSON.stringify({ slug: selected.slug, name: selected.name, priceKobo: selected.priceKobo, qty }));
}

quantity.addEventListener("input", updateTotal);
load();
