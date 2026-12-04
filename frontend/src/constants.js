// Fixed values. The "value" fields must be identical to the ENUMs in database/schema.sql
// and the lists in backend/src/validation.js.

export const TYPES = [
  { value: "itp", label: "ITP", badge: "badge-itp" },
  { value: "rca", label: "RCA", badge: "badge-rca" },
  { value: "rovinieta", label: "Road tax", badge: "badge-road-tax" },
  { value: "revizie", label: "Service", badge: "badge-service" },
];

export const TYPE_LABELS = Object.fromEntries(TYPES.map((t) => [t.value, t.label]));

export const TYPE_BADGES = Object.fromEntries(TYPES.map((t) => [t.value, t.badge]));

export const STATUS_LABELS = {
  overdue: "Overdue",
  soon: "Due in 30 days",
  ok: "Up to date",
  done: "Done",
};

export const FUELS = [
  { value: "petrol", label: "Petrol" },
  { value: "diesel", label: "Diesel" },
  { value: "hybrid", label: "Hybrid" },
  { value: "electric", label: "Electric" },
  { value: "lpg", label: "LPG" },
];

export const FUEL_LABELS = Object.fromEntries(FUELS.map((f) => [f.value, f.label]));

// Papers of a car. "reminder": a document of this kind can also create a deadline
export const DOC_KINDS = [
  { value: "registration", label: "Registration certificate (talon)" },
  { value: "civ", label: "Vehicle ID card (CIV)" },
  { value: "insurance", label: "Insurance policy (RCA / CASCO)", reminder: "rca" },
  { value: "itp", label: "ITP certificate", reminder: "itp" },
  { value: "road_tax", label: "Road tax (rovinietă)", reminder: "rovinieta" },
  { value: "invoice", label: "Service invoice" },
  { value: "other", label: "Other" },
];

export const DOC_KIND_LABELS = Object.fromEntries(DOC_KINDS.map((k) => [k.value, k.label]));

// The same limits as on the server
export const LIMITS = {
  titleMax: 100,
  notesMax: 500,
  nameMax: 60,
  costMax: 1_000_000,
  kmMax: 2_000_000,
  yearFirstCar: 1950,
  yearsAhead: 10,
  fileMaxMb: 5,
};

export const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];