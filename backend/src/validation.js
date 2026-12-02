// Server side validation: data coming from the client is never trusted.
import { cars } from "./data.js";

// Must be identical to the values in frontend/src/constants.js (TYPES)
export const TYPES = ["itp", "rca", "rovinieta", "revizie"];
const TITLE_MAX = 100;
const NOTES_MAX = 500;
const YEAR_MIN = 2000;
const YEAR_MAX = new Date().getFullYear() + 10;

// "YYYY-MM-DD" that is also a real calendar day (no 2027-02-30)
function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// partial = true for PATCH (only the fields that were sent are checked)
export function validateReminder(body, { partial = false } = {}) {
  const errors = [];
  const data = {};

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim() === "") {
      errors.push("title is required");
    } else if (body.title.trim().length > TITLE_MAX) {
      errors.push(`title has at most ${TITLE_MAX} characters`);
    } else {
      data.title = body.title.trim();
    }
  }

  if (!partial || body.type !== undefined) {
    if (!TYPES.includes(body.type)) {
      errors.push(`type must be one of: ${TYPES.join(", ")}`);
    } else {
      data.type = body.type;
    }
  }

  if (!partial || body.carId !== undefined) {
    const carId = parseId(body.carId);
    if (!carId || !cars.some((c) => c.id === carId)) {
      errors.push("carId must be the id of an existing car");
    } else {
      data.carId = carId;
    }
  }

  if (!partial || body.expires !== undefined) {
    const year = isValidDate(body.expires) ? Number(body.expires.slice(0, 4)) : 0;
    if (year < YEAR_MIN || year > YEAR_MAX) {
      errors.push(`expires must be a date (YYYY-MM-DD) between ${YEAR_MIN} and ${YEAR_MAX}`);
    } else {
      data.expires = body.expires;
    }
  }

  if (body.done !== undefined) {
    if (typeof body.done !== "boolean") {
      errors.push("done must be true or false");
    } else {
      data.done = body.done;
    }
  } else if (!partial) {
    data.done = false;
  }

  // notes is optional, so it is checked only when it was sent
  if (body.notes !== undefined) {
    if (typeof body.notes !== "string") {
      errors.push("notes must be text");
    } else if (body.notes.trim().length > NOTES_MAX) {
      errors.push(`notes has at most ${NOTES_MAX} characters`);
    } else {
      data.notes = body.notes.trim();
    }
  }

  return { errors, data };
}

// Ids from the URL come as text; only positive integers are accepted
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}