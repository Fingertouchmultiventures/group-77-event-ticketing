import { clearSession, dashboardForRole, syncSession } from "./session.js";

let session = await syncSession();
if (!session) location.replace("/pages/auth.html");

function renderAccount(current) {
  if (!current) return;
  const dest = dashboardForRole(current.user.role);
  const dashboardLink = document.getElementById("dashboardLink");
  dashboardLink.href = dest.href;
  dashboardLink.textContent = dest.label;
  document.getElementById("accountSummary").textContent = `${current.user.name} · ${current.user.email} · Role: ${current.user.role}`;
}
renderAccount(session);

document.getElementById("logoutBtn").addEventListener("click", () => {
  clearSession();
  location.href = "/pages/auth.html";
});

document.getElementById("changePasswordForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("changePasswordError");
  const success = document.getElementById("changePasswordSuccess");
  error.hidden = true;
  success.hidden = true;

  const newPassword = document.getElementById("newPassword").value;
  if (newPassword !== document.getElementById("confirmPassword").value) {
    error.textContent = "The new passwords do not match.";
    error.hidden = false;
    return;
  }

  try {
    const response = await fetch(`${window.G77_API_BASE}/api/auth/password-change`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
      body: JSON.stringify({
        currentPassword: document.getElementById("currentPassword").value,
        newPassword,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      error.textContent = data.message;
      error.hidden = false;
      if (response.status === 401) clearSession();
      return;
    }

    document.getElementById("changePasswordForm").reset();
    success.textContent = data.message;
    success.hidden = false;
  } catch {
    error.textContent = "Could not reach the server. Please try again.";
    error.hidden = false;
  }
});
