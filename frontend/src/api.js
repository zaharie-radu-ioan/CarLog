export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

// ---------- Login token ----------

const TOKEN_KEY = "carlog_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// AuthProvider registers a logout function here, called on a 401
let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// The "Authorization: Bearer ..." header, or nothing when nobody is logged in
function authHeader() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Token expired or invalid on a protected route: log out
function checkUnauthorized(res, path) {
  if (res.status === 401 && getToken() && !path.startsWith("/auth/")) {
    onUnauthorized();
  }
}

// Shared helper: sends JSON (or a file) and throws if the response is not 2xx
async function request(path, options = {}) {
  // A FormData body (file upload) sets its own Content-Type, with the boundary
  const isForm = options.body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...authHeader(),
      ...options.headers,
    },
  });
  if (!res.ok) {
    // The own API answers with { error: "..." }
    const body = await res.json().catch(() => ({}));
    checkUnauthorized(res, path);
    throw new Error(body.error || `Server error: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

// ---------- Login ----------

// The field names (nume, email, parola) are the ones the API expects
export function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, parola: password }),
  });
}

export function register(name, email, password) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ nume: name, email, parola: password }),
  });
}

export function fetchMe() {
  return request("/auth/me");
}

// ---------- Deadlines ----------

// carId is optional: only the deadlines of one car
export function fetchReminders(carId) {
  return request(carId ? `/reminders?carId=${carId}` : "/reminders");
}

export function fetchReminder(id) {
  return request(`/reminders/${id}`);
}

export function createReminder(reminder) {
  return request("/reminders", { method: "POST", body: JSON.stringify(reminder) });
}

export function updateReminder(id, changes) {
  return request(`/reminders/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteReminder(id) {
  return request(`/reminders/${id}`, { method: "DELETE" });
}

// ---------- Cars ----------

export function fetchCars() {
  return request("/cars");
}

export function fetchCar(id) {
  return request(`/cars/${id}`);
}

export function createCar(car) {
  return request("/cars", { method: "POST", body: JSON.stringify(car) });
}

export function updateCar(id, changes) {
  return request(`/cars/${id}`, { method: "PATCH", body: JSON.stringify(changes) });
}

export function deleteCar(id) {
  return request(`/cars/${id}`, { method: "DELETE" });
}

// ---------- Documents ----------

export function fetchDocuments(carId) {
  return request(`/cars/${carId}/documents`);
}

// fields: { file, kind, title, validUntil }
export function uploadDocument(carId, fields) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== "" && value !== null && value !== undefined) form.append(key, value);
  }
  return request(`/cars/${carId}/documents`, { method: "POST", body: form });
}

export function deleteDocument(id) {
  return request(`/documents/${id}`, { method: "DELETE" });
}

// The file comes through fetch (not a plain link), so it can carry the login token.
// Returns a temporary local address (blob:) that the browser can open.
export async function fetchDocumentFile(id) {
  const path = `/documents/${id}/file`;
  const res = await fetch(`${API_URL}${path}`, { headers: authHeader() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    checkUnauthorized(res, path);
    throw new Error(body.error || `Server error: ${res.status}`);
  }
  return URL.createObjectURL(await res.blob());
}