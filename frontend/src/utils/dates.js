
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function daysLeft(expires, today = new Date()) {
  const [y, m, d] = expires.split("-").map(Number);
  const end = Date.UTC(y, m - 1, d);
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((end - start) / 86400000);
}

export function formatDate(expires) {
  const [y, m, d] = expires.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function status(reminder) {
  if (reminder.done) return "done";
  const days = daysLeft(reminder.expires);
  if (days < 0) return "overdue";
  if (days <= 30) return "soon";
  return "ok";
}

export function relativeDays(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 0) return `in ${days} days`;
  if (days === -1) return "yesterday";
  return `${-days} days ago`;
}

// Today as "YYYY-MM-DD" in local time; used as min="" on date fields
export function todayISO(now = new Date()) {
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

// "YYYY-MM-DD" moved a number of months ahead, from today
export function addMonthsISO(months, now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth() + months, now.getDate());
  return todayISO(date);
}

// The latest accepted due date: 10 years from today
export function maxDateISO(years = 10) {
  return addMonthsISO(years * 12);
}

// Checks a due date like the server does. keep = the saved date, which may stay as it is.
// Returns an error message, or "" if the date is fine.
export function checkFutureDate(value, keep) {
  if (!value) return "The date is required.";
  if (value === keep) return "";
  if (value < todayISO()) return "The date cannot be in the past.";
  if (value > maxDateISO()) return "The date can be at most 10 years from today.";
  return "";
}