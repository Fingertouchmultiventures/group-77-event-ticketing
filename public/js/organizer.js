import { clearSession, syncSession } from "./session.js";

const session = await syncSession();
if (!session || session.user.role !== "organizer") location.replace("/pages/auth.html");
const { user, token } = session;

document.getElementById("who").textContent = `${user.name} • Organizer`;
document.getElementById("logoutBtn").addEventListener("click", () => {
  clearSession();
  location.href = "/";
});

let bookings = [];
document.getElementById("loadBtn").addEventListener("click", async () => {
  const response = await fetch(`${window.G77_API_BASE}/api/organizer/bookings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  bookings = response.ok ? await response.json() : [];
  const box = document.getElementById("bookingsList");
  box.innerHTML = "";
  if (!bookings.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No bookings yet.";
    box.appendChild(empty);
    return;
  }
  for (const booking of bookings) {
    const row = document.createElement("div");
    row.className = "user-row";
    const title = document.createElement("strong");
    title.textContent = booking.title;
    const details = document.createElement("span");
    details.className = "muted";
    details.textContent = `${booking.tier_name} • Qty ${booking.qty} • ${booking.status} • Ref ${booking.ref}`;
    row.append(title, details);
    box.appendChild(row);
  }
});

function escapeCsv(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

document.getElementById("exportBtn").addEventListener("click", () => {
  if (!bookings.length) return alert("Load bookings first.");
  const rows = bookings.map((booking) => [
    booking.ref,
    booking.title,
    booking.tier_name,
    booking.qty,
    booking.status,
  ].map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([`ref,title,tier,qty,status\n${rows}`], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "group77-bookings.csv";
  link.click();
});

async function loadUsers() {
  const list = document.getElementById("usersList");
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/organizer/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return;
    const users = await response.json();
    list.innerHTML = "";
    for (const account of users) {
      const row = document.createElement("div");
      row.className = "user-row";
      const identity = document.createElement("span");
      identity.textContent = `${account.name || "Unnamed"} (${account.email})`;
      const roleTag = document.createElement("span");
      roleTag.className = "tag";
      roleTag.textContent = account.role;
      row.append(identity, roleTag);
      list.appendChild(row);
    }
  } catch {
    list.textContent = "";
  }
}

document.getElementById("roleForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("roleError");
  const success = document.getElementById("roleSuccess");
  error.hidden = true;
  success.hidden = true;
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/organizer/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        email: document.getElementById("roleEmail").value.trim(),
        role: document.getElementById("roleSelect").value,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      error.textContent = data.message;
      error.hidden = false;
      return;
    }
    document.getElementById("roleForm").reset();
    success.textContent = `Updated ${data.user.email} to ${data.user.role}.`;
    success.hidden = false;
    loadUsers();
  } catch {
    error.textContent = "Could not reach the server. Please try again.";
    error.hidden = false;
  }
});

loadUsers();
