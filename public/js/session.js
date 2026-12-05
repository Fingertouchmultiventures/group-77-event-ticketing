export function dashboardForRole(role) {
  if (role === "organizer") return { href: "/pages/organizer.html", label: "Organizer dashboard" };
  if (role === "staff") return { href: "/pages/checkin.html", label: "Staff check-in" };
  return { href: "/pages/my-tickets.html", label: "My tickets" };
}

export function getStoredSession() {
  const token = localStorage.getItem("g77_token");
  if (!token) return null;
  try {
    const user = JSON.parse(localStorage.getItem("g77_user") || "null");
    if (!user) return null;
    return { token, user };
  } catch {
    return null;
  }
}

export function saveSession({ token, user }) {
  localStorage.setItem("g77_token", token);
  localStorage.setItem("g77_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("g77_token");
  localStorage.removeItem("g77_user");
}

export async function syncSession() {
  const stored = getStoredSession();
  if (!stored) return null;
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${stored.token}` },
    });
    if (response.status === 401) {
      clearSession();
      return null;
    }
    if (!response.ok) return stored;
    const data = await response.json();
    saveSession(data);
    return data;
  } catch {
    return stored;
  }
}
