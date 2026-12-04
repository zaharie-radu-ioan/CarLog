
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

// Shared helper: sends JSON (or a file) and throws if the response is not 2xx
async function request(path, options = {}) {
  // A FormData body (file upload) sets its own Content-Type, with the boundary
  const isForm = options.body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: isForm ? options.headers : { "Content-Type": "application/json", ...options.headers },
  });
  if (!res.ok) {
    // The own API answers with { error: "..." }
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Server error: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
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

// The file comes through fetch (not a plain link), so in stage 11 it can carry the login token.
// Returns a temporary local address (blob:) that the browser can open.
export async function fetchDocumentFile(id) {
  const res = await fetch(`${API_URL}/documents/${id}/file`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Server error: ${res.status}`);
  }
  return URL.createObjectURL(await res.blob());
}