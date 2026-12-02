function show(element, message) {
  element.textContent = message;
  element.hidden = false;
}
function hide(element) {
  element.hidden = true;
  element.textContent = "";
}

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
    role: document.getElementById("signupRole").value,
  };
  const response = await fetch(`${window.G77_API_BASE}/api/auth/signup`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const data = await response.json();
  if (!response.ok) return show(error, data.message);
  localStorage.setItem("g77_token", data.token);
  localStorage.setItem("g77_user", JSON.stringify(data.user));
  show(success, `Account created as ${data.user.role}.`);
});

document.getElementById("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("loginError");
  hide(error);
  const payload = {
    email: document.getElementById("loginEmail").value.trim(),
    password: document.getElementById("loginPassword").value,
  };
  const response = await fetch(`${window.G77_API_BASE}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const data = await response.json();
  if (!response.ok) return show(error, data.message);
  localStorage.setItem("g77_token", data.token);
  localStorage.setItem("g77_user", JSON.stringify(data.user));
  if (data.user.role === "organizer") location.href = "/pages/organizer.html";
  else if (data.user.role === "staff") location.href = "/pages/checkin.html";
  else location.href = "/pages/my-tickets.html";
});
