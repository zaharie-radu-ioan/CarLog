import { Router } from "express";
import { reminders } from "../data.js";
import { parseId, validateReminder } from "../validation.js";

const router = Router();

let nextId = Math.max(0, ...reminders.map((r) => r.id)) + 1;

// Checks :id and finds the item, or answers with 400 / 404
function findIndex(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return -1;
  }
  const index = reminders.findIndex((r) => r.id === id);
  if (index === -1) {
    res.status(404).json({ error: "Reminder not found" });
  }
  return index;
}

// GET /reminders
router.get("/", (req, res) => {
  res.json(reminders);
});

// GET /reminders/:id
router.get("/:id", (req, res) => {
  const index = findIndex(req, res);
  if (index === -1) return;
  res.json(reminders[index]);
});

// POST /reminders
router.post("/", (req, res) => {
  const { errors, data } = validateReminder(req.body ?? {});
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  const reminder = { id: nextId++, ...data };
  reminders.push(reminder);
  res.status(201).json(reminder);
});

// PATCH /reminders/:id (partial update)
router.patch("/:id", (req, res) => {
  const index = findIndex(req, res);
  if (index === -1) return;
  const { errors, data } = validateReminder(req.body ?? {}, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  reminders[index] = { ...reminders[index], ...data };
  res.json(reminders[index]);
});

// DELETE /reminders/:id
router.delete("/:id", (req, res) => {
  const index = findIndex(req, res);
  if (index === -1) return;
  reminders.splice(index, 1);
  res.status(204).end();
});

export default router;