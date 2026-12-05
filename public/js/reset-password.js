function show(element, message) {
  element.textContent = message;
  element.hidden = false;
}

const form = document.getElementById("resetPasswordForm");
const error = document.getElementById("resetError");
const success = document.getElementById("resetSuccess");
const token = new URLSearchParams(location.search).get("token");
history.replaceState(null, "", location.pathname);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.hidden = true;
  success.hidden = true;
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  if (!token) return show(error, "This reset link is invalid or expired. Request a new one.");
  if (newPassword !== confirmPassword) return show(error, "The passwords do not match.");

  try {
    const response = await fetch(`${window.G77_API_BASE}/api/auth/password-reset/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = await response.json();
    if (!response.ok) return show(error, data.message);
    form.reset();
    show(success, data.message);
  } catch {
    show(error, "Could not reach the server. Please try again.");
  }
});
