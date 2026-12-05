import { clearSession, syncSession } from "./session.js";

const box = document.getElementById("ticketsBox");
const session = await syncSession();
if (!session) location.replace("/pages/auth.html");
const token = session.token;

document.getElementById("logoutBtn").addEventListener("click", () => {
  clearSession();
  location.href = "/";
});

async function load() {
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/my/tickets`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error("Could not load your tickets. Please sign in again.");
    const tickets = await response.json();
    if (!tickets.length) {
      box.textContent = "You do not have any tickets yet.";
      return;
    }
    box.innerHTML = tickets.map((ticket) => `
      <article style="background:#fff;padding:18px;border-radius:14px;margin:12px 0;max-width:600px">
        <h3>${ticket.title}</h3><p class="muted">${ticket.venue} • ${new Date(ticket.starts_at).toLocaleString("en-NG")}</p>
        <p><strong>Ref:</strong> ${ticket.ref} • <strong>Tier:</strong> ${ticket.tier_name} • <strong>Qty:</strong> ${ticket.qty}</p>
        <p><strong>Total:</strong> ₦${(ticket.total_kobo / 100).toLocaleString("en-NG")} • <strong>Status:</strong> ${ticket.status}</p>
        ${ticket.qr ? `<div style="background:#0b1b3a;color:#fff;padding:14px;border-radius:10px;text-align:center;word-break:break-all">Signed QR: ${ticket.qr}</div>` : ""}
      </article>`).join("");
  } catch (error) {
    box.textContent = error.message || "Could not load your tickets.";
  }
}
load();
