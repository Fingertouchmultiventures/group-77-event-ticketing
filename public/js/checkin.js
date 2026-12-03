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
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("g77_token")}` },
    body: JSON.stringify({ qr }),
  });
  const data = await response.json();
  box.innerHTML = response.ok
    ? `<strong style="color:#027a48">Checked in</strong><p>${data.attendee_name} • ${data.title} • ${data.tier_name}</p>`
    : `<strong style="color:#b42318">Rejected: ${data.error}</strong><p>${data.message}</p>`;
});
