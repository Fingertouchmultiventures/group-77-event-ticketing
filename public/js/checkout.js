let seconds = 600;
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
pay.addEventListener("click", () => {
  pay.disabled = true;
  pay.textContent = "Processing...";
  setTimeout(() => {
    clearInterval(interval);
    pay.textContent = "Paid";
    message.textContent = "Mock payment successful. Ticket reference: G77-DEMO12";
  }, 900);
});
document.getElementById("cancelBtn").addEventListener("click", () => {
  clearInterval(interval);
  pay.disabled = true;
  message.textContent = "Booking cancelled.";
});
