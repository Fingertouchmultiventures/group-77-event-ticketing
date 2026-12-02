const box = document.getElementById("ticketsBox");
const token = localStorage.getItem("g77_token");

async function load() {
  let tickets = [];
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/my/tickets`, { headers: { Authorization: `Bearer ${token}` } });
    if (response.ok) tickets = await response.json();
  } catch {}
  if (!tickets.length) {
    tickets = [{ ref: "G77-DEMO12", title: "Lekki Food & Music Fair", starts_at: "2026-12-12T16:00:00", venue: "Lekki Leisure Lake", tier_name: "General", qty: 2, total_kobo: 800000, status: "paid" }];
  }
  box.innerHTML = tickets.map((ticket) => `
    <article style="background:#fff;padding:18px;border-radius:14px;margin:12px 0;max-width:600px">
      <h3>${ticket.title}</h3><p class="muted">${ticket.venue} • ${new Date(ticket.starts_at).toLocaleString("en-NG")}</p>
      <p><strong>Ref:</strong> ${ticket.ref} • <strong>Tier:</strong> ${ticket.tier_name} • <strong>Qty:</strong> ${ticket.qty}</p>
      <p><strong>Total:</strong> ₦${(ticket.total_kobo / 100).toLocaleString("en-NG")} • <strong>Status:</strong> ${ticket.status}</p>
      <div style="background:#0b1b3a;color:#fff;padding:14px;border-radius:10px;text-align:center">QR: ${ticket.ref} • GROUP77</div>
    </article>`).join("");
}
load();
