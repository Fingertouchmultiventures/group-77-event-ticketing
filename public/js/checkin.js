import { clearSession, syncSession } from "./session.js";

const session = await syncSession();
if (!session || session.user.role !== "staff") location.replace("/pages/auth.html");

document.getElementById("who").textContent = `${session.user.name} • Staff check-in`;
document.getElementById("logoutBtn").addEventListener("click", () => {
  clearSession();
  location.href = "/";
});

document.getElementById("scanBtn").addEventListener("click", async () => {
  const qr = document.getElementById("qrInput").value.trim();
  const box = document.getElementById("scanResult");
  box.hidden = false;
  if (!qr) {
    box.textContent = "Please enter a QR payload.";
    return;
  }
  const response = await fetch(`${window.G77_API_BASE}/api/checkin/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
    body: JSON.stringify({ qr }),
  });
  const data = await response.json();
  box.replaceChildren();
  const status = document.createElement("strong");
  const detail = document.createElement("p");
  if (response.ok) {
    status.style.color = "#027a48";
    status.textContent = "Checked in";
    detail.textContent = `${data.attendee_name} • ${data.title} • ${data.tier_name}`;
  } else {
    status.style.color = "#b42318";
    status.textContent = `Rejected: ${data.error}`;
    detail.textContent = data.message;
  }
  box.append(status, detail);
});
