export const TYPES = ["itp", "rca", "rovinieta", "revizie"];
export const FUELS = ["petrol", "diesel", "hybrid", "electric", "lpg"];
export const DOC_KINDS = ["registration", "civ", "insurance", "itp", "road_tax", "invoice", "other"];

const TITLE_MAX = 100;
const NOTES_MAX = 500;
const NAME_MAX = 60;
const COST_MAX = 1_000_000;
const KM_MAX = 2_000_000;
const YEAR_FIRST_CAR = 1950;
const YEARS_AHEAD = 10;

const COUNTIES = [
  "AB", "AG", "AR", "B", "BC", "BH", "BN", "BR", "BT", "BV", "BZ", "CJ", "CL", "CS", "CT",
  "CV", "DB", "DJ", "GJ", "GL", "GR", "HD", "HR", "IF", "IL", "IS", "MH", "MM", "MS", "NT",
  "OT", "PH", "SB", "SJ", "SM", "SV", "TL", "TM", "TR", "VL", "VN", "VS",
];

// ---------- Dates ----------

// Today as "YYYY-MM-DD", in the server's local time (not UTC, or after 22:00 it is "tomorrow")
export function todayISO(now = new Date()) {
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

function maxDateISO() {
  const today = todayISO();
  return `${Number(today.slice(0, 4)) + YEARS_AHEAD}${today.slice(4)}`;
}

// "YYYY-MM-DD" that is also a real calendar day (no 2027-02-30)
function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// A date that is today or later. "YYYY-MM-DD" strings compare correctly as text.
// keep: a date that was already saved may stay as it is, even if it is in the past now
// (an overdue ITP can still be edited or marked as done)
function checkFutureDate(value, field, errors, keep) {
  if (!isValidDate(value)) {
    errors.push(`${field} must be a real date (YYYY-MM-DD)`);
    return false;
  }
  if (value === keep) return true;
  if (value < todayISO()) {
    errors.push(`${field} cannot be in the past`);
    return false;
  }
  if (value > maxDateISO()) {
    errors.push(`${field} can be at most ${YEARS_AHEAD} years from today`);
    return false;
  }
  return true;
}

// ---------- Small helpers ----------

// Optional text: missing or empty means NULL in the database
function optionalText(value, field, max, errors) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    errors.push(`${field} must be text`);
    return undefined;
  }
  const text = value.trim();
  if (text.length > max) {
    errors.push(`${field} has at most ${max} characters`);
    return undefined;
  }
  return text === "" ? null : text;
}

// Ids from the URL come as text; only positive integers are accepted ("1 OR 1=1" is not)
export function parseId(value) {
  if (typeof value === "string" && !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// "cj45xyz", "CJ-45-XYZ" or "CJ 45 XYZ" all become "CJ 45 XYZ"; null if it is not a Romanian plate
export function normalizePlate(value) {
  if (typeof value !== "string") return null;
  const compact = value.toUpperCase().replace(/[\s-]/g, "");
  const match = compact.match(/^(B)(\d{2,3})([A-Z]{3})$/) || compact.match(/^([A-Z]{2})(\d{2})([A-Z]{3})$/);
  if (!match || !COUNTIES.includes(match[1])) return null;
  return `${match[1]} ${match[2]} ${match[3]}`;
}

// ---------- Deadlines ----------

// partial = true for PATCH (only the fields that were sent are checked)
// current = the saved deadline, so an old date can be kept when editing
export function validateReminder(body, { partial = false, current = null } = {}) {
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

  // Optional: missing or null means a deadline without a car.
  // Only the format is checked here; the route checks that the car exists and is yours
  if (body.carId === undefined || body.carId === null || body.carId === "") {
    if (!partial || body.carId !== undefined) data.car_id = null;
  } else {
    const carId = typeof body.carId === "number" ? parseId(body.carId) : null;
    if (!carId) {
      errors.push("carId must be the id of one of your cars");
    } else {
      data.car_id = carId;
    }
  }

  if (!partial || body.expires !== undefined) {
    if (checkFutureDate(body.expires, "expires", errors, current?.expires)) {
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

  if (body.notes !== undefined) {
    const notes = optionalText(body.notes, "notes", NOTES_MAX, errors);
    if (notes !== undefined) data.notes = notes;
  }

  // Cost in lei, optional: what the ITP, the policy or the service cost
  if (body.cost !== undefined) {
    const c = body.cost;
    if (c === null || c === "") {
      data.cost = null;
    } else if (typeof c !== "number" || !Number.isFinite(c) || c < 0 || c > COST_MAX) {
      errors.push(`cost must be a number between 0 and ${COST_MAX}`);
    } else if (Math.abs(c * 100 - Math.round(c * 100)) > 1e-6) {
      errors.push("cost has at most 2 decimals");
    } else {
      data.cost = c;
    }
  }

  return { errors, data };
}

// ---------- Cars ----------

// current = the saved car, so the mileage cannot go down when editing
export function validateCar(body, { partial = false, current = null } = {}) {
  const errors = [];
  const data = {};
  const maxYear = new Date().getFullYear() + 1; // next year's models are already sold

  if (!partial || body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length < 2) {
      errors.push("name is required (make and model, e.g. Dacia Logan)");
    } else if (body.name.trim().length > NAME_MAX) {
      errors.push(`name has at most ${NAME_MAX} characters`);
    } else {
      data.name = body.name.trim();
    }
  }

  if (!partial || body.plate !== undefined) {
    const plate = normalizePlate(body.plate);
    if (!plate) {
      errors.push("plate must be a Romanian number plate, e.g. B 123 ABC or CJ 45 XYZ");
    } else {
      data.plate = plate;
    }
  }

  // VIN: optional, 17 characters, letters I, O and Q are never used
  if (body.vin !== undefined) {
    if (body.vin === null || (typeof body.vin === "string" && body.vin.trim() === "")) {
      data.vin = null;
    } else if (typeof body.vin !== "string" || !/^[A-HJ-NPR-Z0-9]{17}$/.test(body.vin.trim().toUpperCase())) {
      errors.push("vin must have 17 letters and digits (without I, O, Q)");
    } else {
      data.vin = body.vin.trim().toUpperCase();
    }
  }

  if (!partial || body.year !== undefined) {
    if (!Number.isInteger(body.year) || body.year < YEAR_FIRST_CAR || body.year > maxYear) {
      errors.push(`year must be between ${YEAR_FIRST_CAR} and ${maxYear}`);
    } else {
      data.year = body.year;
    }
  }

  if (!partial || body.fuel !== undefined) {
    if (!FUELS.includes(body.fuel)) {
      errors.push(`fuel must be one of: ${FUELS.join(", ")}`);
    } else {
      data.fuel = body.fuel;
    }
  }

  if (!partial || body.km !== undefined) {
    if (!Number.isInteger(body.km) || body.km < 0 || body.km > KM_MAX) {
      errors.push(`km must be a whole number between 0 and ${KM_MAX}`);
    } else if (current && body.km < current.km) {
      errors.push(`km cannot go down (it was ${current.km} km)`);
    } else {
      data.km = body.km;
    }
  }

  if (body.notes !== undefined) {
    const notes = optionalText(body.notes, "notes", NOTES_MAX, errors);
    if (notes !== undefined) data.notes = notes;
  }

  return { errors, data };
}

// ---------- Documents ----------

// The text fields of an upload (multipart/form-data, so everything arrives as text)
export function validateDocument(body) {
  const errors = [];
  const data = {};

  if (!DOC_KINDS.includes(body.kind)) {
    errors.push(`kind must be one of: ${DOC_KINDS.join(", ")}`);
  } else {
    data.kind = body.kind;
  }

  if (typeof body.title !== "string" || body.title.trim() === "") {
    errors.push("title is required");
  } else if (body.title.trim().length > TITLE_MAX) {
    errors.push(`title has at most ${TITLE_MAX} characters`);
  } else {
    data.title = body.title.trim();
  }

  if (body.validUntil === undefined || body.validUntil === "") {
    data.valid_until = null;
  } else if (checkFutureDate(body.validUntil, "validUntil", errors)) {
    data.valid_until = body.validUntil;
  }

  return { errors, data };
}