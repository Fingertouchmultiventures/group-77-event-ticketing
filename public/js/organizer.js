const user = JSON.parse(localStorage.getItem("g77_user") || "null");
const token = localStorage.getItem("g77_token");
if (!user || user.role !== "organizer") location.href = "/pages/auth.html";
document.getElementById("who").textContent = `${user.name} • Organizer`;
document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("g77_token");
  localStorage.removeItem("g77_user");
  location.href = "/";
});
let bookings = [];
document.getElementById("loadBtn").addEventListener("click", async () => {
  const response = await fetch(`${window.G77_API_BASE}/api/organizer/bookings`, { headers: { Authorization: `Bearer ${token}` } });
  bookings = response.ok ? await response.json() : [];
  const box = document.getElementById("bookingsList");
  box.innerHTML = bookings.length
    ? bookings.map((booking) => `<div style="background:#fff;padding:12px;border-radius:10px;margin-bottom:8px"><strong>${booking.title}</strong> — ${booking.tier_name} • Qty ${booking.qty} • ${booking.status} • Ref ${booking.ref}</div>`).join("")
    : "<p class='muted'>No bookings yet.</p>";
});
document.getElementById("exportBtn").addEventListener("click", () => {
  if (!bookings.length) return alert("Load bookings first.");
  const rows = bookings.map((booking) => `${booking.ref},${booking.title},${booking.tier_name},${booking.qty},${booking.status}`).join("\n");
  const blob = new Blob([`ref,title,tier,qty,status\n${rows}`], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "group77-bookings.csv";
  link.click();
});
