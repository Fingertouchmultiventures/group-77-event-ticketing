import { clearSession, dashboardForRole, saveSession, syncSession } from "./session.js";

function show(element, message) {
  element.textContent = message;
  element.hidden = false;
}
function hide(element) {
  element.hidden = true;
  element.textContent = "";
}

async function postJson(path, payload) {
  const response = await fetch(`${window.G77_API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  return { response, data };
}

function showActiveSession(session) {
  const card = document.getElementById("activeSessionCard");
  if (!card || !session) return;
  const dest = dashboardForRole(session.user.role);
  document.getElementById("activeSessionText").textContent = `Signed in as ${session.user.name} (${session.user.role})`;
  document.getElementById("activeSessionMeta").textContent = session.user.email;
  const dashLink = document.getElementById("activeDashboardLink");
  dashLink.href = dest.href;
  dashLink.textContent = dest.label;
  card.hidden = false;
}

document.getElementById("activeLogoutBtn")?.addEventListener("click", () => {
  clearSession();
  document.getElementById("activeSessionCard").hidden = true;
});

syncSession().then((session) => {
  if (session) showActiveSession(session);
});

const roleSelect = document.getElementById("signupRole");
const codeLabel = document.getElementById("signupCodeLabel");
const codeInput = document.getElementById("signupAccessCode");
roleSelect.addEventListener("change", () => {
  const privileged = roleSelect.value !== "attendee";
  codeLabel.hidden = !privileged;
  codeInput.required = privileged;
  if (!privileged) codeInput.value = "";
});

document.getElementById("signupForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("signupError");
  const success = document.getElementById("signupSuccess");
  hide(error);
  hide(success);
  const payload = {
    name: document.getElementById("signupName").value.trim(),
    email: document.getElementById("signupEmail").value.trim(),
    password: document.getElementById("signupPassword").value,
    role: roleSelect.value,
    accessCode: codeInput.value,
  };
  try {
    const { response, data } = await postJson("/api/auth/signup", payload);
    if (!response.ok) return show(error, data.message);
    saveSession(data);
    showActiveSession(data);
    show(success, `Account created as ${data.user.role}.`);
    if (data.user.role !== "attendee") setTimeout(() => { location.href = dashboardForRole(data.user.role).href; }, 800);
  } catch {
    show(error, "Could not reach the server. Please try again.");
  }
});

document.getElementById("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("loginError");
  hide(error);
  const payload = {
    email: document.getElementById("loginEmail").value.trim(),
    password: document.getElementById("loginPassword").value,
  };
  try {
    const { response, data } = await postJson("/api/auth/login", payload);
    if (!response.ok) return show(error, data.message);
    saveSession(data);
    location.href = dashboardForRole(data.user.role).href;
  } catch {
    show(error, "Could not reach the server. Please try again.");
  }
});

document.getElementById("passwordResetRequestForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("passwordResetRequestError");
  const success = document.getElementById("passwordResetRequestSuccess");
  hide(error);
  hide(success);
  try {
    const { response, data } = await postJson("/api/auth/password-reset", {
      email: document.getElementById("resetEmail").value.trim(),
    });
    if (!response.ok) return show(error, data.message);
    show(success, data.message);
  } catch {
    show(error, "Could not reach the server. Please try again.");
  }
});
