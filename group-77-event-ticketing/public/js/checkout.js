const token = localStorage.getItem("g77_token");
const selected = JSON.parse(localStorage.getItem("g77_selected_tier") || "null");
if (!token) location.href = "/pages/auth.html";
if (!selected) location.href = "/pages/event.html";

let seconds = 600;
let bookingId = null;
const timer = document.getElementById("timer");
const pay = document.getElementById("payBtn");
const message = document.getElementById("payMsg");
const interval = setInterval(() => {
  seconds--;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  timer.textContent = `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  if (seconds <= 0) {
    clearInterval(interval);
    pay.disabled = true;
    message.textContent = "Your hold expired.";
  }
}, 1000);
pay.addEventListener("click", async () => {
  if (!selected?.id) {
    message.textContent = "Select a ticket tier first.";
    return;
  }
  pay.disabled = true;
  pay.textContent = "Processing...";
  try {
    if (!bookingId) {
      const bookingResponse = await fetch(`${window.G77_API_BASE}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ tierId: selected.id, qty: selected.qty }),
      });
      const booking = await bookingResponse.json();
      if (!bookingResponse.ok) throw new Error(booking.message || "Could not reserve tickets.");
      bookingId = booking.id;
    }
    const payResponse = await fetch(`${window.G77_API_BASE}/api/bookings/${encodeURIComponent(bookingId)}/pay`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const payment = await payResponse.json();
    if (!payResponse.ok) throw new Error(payment.message || "Mock payment failed.");
    clearInterval(interval);
    pay.textContent = "Paid";
    message.textContent = `Mock payment successful. Ticket reference: ${payment.ref}`;
  } catch (error) {
    pay.disabled = false;
    pay.textContent = "Try mock payment again";
    message.textContent = error.message;
  }
});
document.getElementById("cancelBtn").addEventListener("click", async () => {
  if (bookingId) {
    await fetch(`${window.G77_API_BASE}/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  }
  clearInterval(interval);
  pay.disabled = true;
  message.textContent = "Booking cancelled.";
});
