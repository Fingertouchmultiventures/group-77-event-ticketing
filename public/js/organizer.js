import { clearSession, syncSession } from "./session.js";

const session = await syncSession();
if (!session || session.user.role !== "organizer") location.replace("/pages/auth.html");
const { user, token } = session;

document.getElementById("who").textContent = `${user.name} • Organizer`;
document.getElementById("logoutBtn").addEventListener("click", () => {
  clearSession();
  location.href = "/";
});

let bookings = [];
document.getElementById("loadBtn").addEventListener("click", async () => {
  const response = await fetch(`${window.G77_API_BASE}/api/organizer/bookings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  bookings = response.ok ? await response.json() : [];
  const box = document.getElementById("bookingsList");
  box.innerHTML = "";
  if (!bookings.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No bookings yet.";
    box.appendChild(empty);
    return;
  }
  for (const booking of bookings) {
    const row = document.createElement("div");
    row.className = "user-row";
    const title = document.createElement("strong");
    title.textContent = booking.title;
    const details = document.createElement("span");
    details.className = "muted";
    details.textContent = `${booking.tier_name} • Qty ${booking.qty} • ${booking.status} • Ref ${booking.ref}`;
    row.append(title, details);
    box.appendChild(row);
  }
});

function escapeCsv(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

document.getElementById("exportBtn").addEventListener("click", () => {
  if (!bookings.length) return alert("Load bookings first.");
  const rows = bookings.map((booking) => [
    booking.ref,
    booking.title,
    booking.tier_name,
    booking.qty,
    booking.status,
  ].map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([`ref,title,tier,qty,status\n${rows}`], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "group77-bookings.csv";
  link.click();
});

function showMessage(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function hideMessage(element) {
  element.hidden = true;
  element.textContent = "";
}

async function loadUsers() {
  const list = document.getElementById("usersList");
  const actionError = document.getElementById("usersActionError");
  const actionSuccess = document.getElementById("usersActionSuccess");
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/organizer/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return;
    const users = await response.json();
    list.innerHTML = "";
    if (!users.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No users found.";
      list.appendChild(empty);
      return;
    }
    for (const account of users) {
      const row = document.createElement("div");
      row.className = "user-row";
      row.style.flexWrap = "wrap";

      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = account.name || "Unnamed";
      const meta = document.createElement("div");
      meta.className = "muted";
      meta.textContent = `${account.email} • ${account.booking_count ?? 0} booking(s) • ID: ${account.id}`;
      info.append(name, meta);

      const controls = document.createElement("div");
      controls.className = "header-actions";

      const select = document.createElement("select");
      select.setAttribute("aria-label", `Role for ${account.email}`);
      select.style.width = "auto";
      select.style.minHeight = "38px";
      for (const roleOption of ["attendee", "staff", "organizer"]) {
        const opt = document.createElement("option");
        opt.value = roleOption;
        opt.textContent = roleOption;
        opt.selected = account.role === roleOption;
        select.appendChild(opt);
      }

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn btn-outline";
      saveBtn.textContent = "Save role";
      saveBtn.addEventListener("click", async () => {
        hideMessage(actionError);
        hideMessage(actionSuccess);
        const res = await fetch(`${window.G77_API_BASE}/api/organizer/roles`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ email: account.email, role: select.value }),
        });
        const data = await res.json();
        if (!res.ok) return showMessage(actionError, data.message);
        showMessage(actionSuccess, `Updated ${data.user.email} to ${data.user.role}.`);
        loadUsers();
      });

      controls.append(select, saveBtn);

      if (account.id !== user.id) {
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn btn-outline";
        deleteBtn.style.color = "#a43126";
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", async () => {
          if (!confirm(`Delete user ${account.email}? This will also remove their bookings.`)) return;
          hideMessage(actionError);
          hideMessage(actionSuccess);
          const res = await fetch(`${window.G77_API_BASE}/api/organizer/users/${encodeURIComponent(account.id)}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json();
          if (!res.ok) return showMessage(actionError, data.message);
          showMessage(actionSuccess, `Deleted user ${data.email}.`);
          loadUsers();
        });
        controls.appendChild(deleteBtn);
      }

      row.append(info, controls);
      list.appendChild(row);
    }
  } catch {
    list.textContent = "";
  }
}

document.getElementById("refreshUsersBtn").addEventListener("click", loadUsers);

document.getElementById("createUserForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("createUserError");
  const success = document.getElementById("createUserSuccess");
  hideMessage(error);
  hideMessage(success);
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/organizer/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: document.getElementById("createUserName").value.trim(),
        email: document.getElementById("createUserEmail").value.trim(),
        password: document.getElementById("createUserPassword").value,
        role: document.getElementById("createUserRole").value,
      }),
    });
    const data = await response.json();
    if (!response.ok) return showMessage(error, data.message);
    document.getElementById("createUserForm").reset();
    showMessage(success, `Created ${data.user.email} as ${data.user.role}.`);
    loadUsers();
  } catch {
    showMessage(error, "Could not reach the server. Please try again.");
  }
});

document.getElementById("roleForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("roleError");
  const success = document.getElementById("roleSuccess");
  hideMessage(error);
  hideMessage(success);
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/organizer/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        email: document.getElementById("roleEmail").value.trim(),
        role: document.getElementById("roleSelect").value,
      }),
    });
    const data = await response.json();
    if (!response.ok) return showMessage(error, data.message);
    document.getElementById("roleForm").reset();
    showMessage(success, `Updated ${data.user.email} to ${data.user.role}.`);
    loadUsers();
  } catch {
    showMessage(error, "Could not reach the server. Please try again.");
  }
});

function authHeaders() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

function fillSelect(select, items, label, value, emptyText) {
  select.replaceChildren();
  if (!items.length) {
    const none = document.createElement("option");
    none.value = "";
    none.textContent = emptyText;
    select.appendChild(none);
    return;
  }
  for (const item of items) {
    const option = document.createElement("option");
    option.value = value(item);
    option.textContent = label(item);
    select.appendChild(option);
  }
}

async function loadAssignments() {
  const list = document.getElementById("assignmentsList");
  const actionError = document.getElementById("assignError");
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/organizer/staff-assignments`, { headers: authHeaders() });
    if (!response.ok) return;
    const data = await response.json();
    fillSelect(document.getElementById("assignEvent"), data.events, (e) => e.title, (e) => e.id, "No events yet");
    fillSelect(document.getElementById("assignStaff"), data.staff, (s) => `${s.name || "Staff"} (${s.email})`, (s) => s.email, "No staff accounts yet");
    list.replaceChildren();
    if (!data.assignments.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No staff assigned yet.";
      list.appendChild(empty);
      return;
    }
    for (const item of data.assignments) {
      const row = document.createElement("div");
      row.className = "user-row";
      const info = document.createElement("span");
      info.textContent = `${item.event_title} \u2014 ${item.staff_name || "Staff"} (${item.staff_email})`;
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn-outline";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", async () => {
        hideMessage(actionError);
        const res = await fetch(
          `${window.G77_API_BASE}/api/organizer/staff-assignments/${encodeURIComponent(item.event_id)}/${encodeURIComponent(item.staff_id)}`,
          { method: "DELETE", headers: authHeaders() },
        );
        if (!res.ok) return showMessage(actionError, (await res.json()).message);
        loadAssignments();
      });
      row.append(info, removeBtn);
      list.appendChild(row);
    }
  } catch {
    list.textContent = "";
  }
}

document.getElementById("assignForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.getElementById("assignError");
  const success = document.getElementById("assignSuccess");
  hideMessage(error);
  hideMessage(success);
  try {
    const response = await fetch(`${window.G77_API_BASE}/api/organizer/staff-assignments`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        eventId: document.getElementById("assignEvent").value,
        staffEmail: document.getElementById("assignStaff").value,
      }),
    });
    const data = await response.json();
    if (!response.ok) return showMessage(error, data.message);
    showMessage(success, `${data.staff.email} can now scan tickets for ${data.eventTitle}.`);
    loadAssignments();
  } catch {
    showMessage(error, "Could not reach the server. Please try again.");
  }
});

loadUsers();
loadAssignments();
