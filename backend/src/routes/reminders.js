import { Router } from "express";
import { pool, userOwnsCar } from "../db.js";
import { parseId, validateReminder } from "../validation.js";

const router = Router();

// Ownership rule: every query filters by req.user.id,
// the id from the token, never by a user_id sent by the client.

// JOIN with types (the category name) and LEFT JOIN with cars (a deadline may have no car).
// The column aliases (carId, carName...) are the field names the frontend uses.
const SELECT_REMINDER = `
  SELECT r.id, r.title, r.type, t.name AS typeName, r.expires, r.done, r.notes, r.cost,
         r.car_id AS carId, c.name AS carName, c.plate AS carPlate,
         r.created_at AS createdAt
  FROM reminders r
  JOIN types t ON t.code = r.type
  LEFT JOIN cars c ON c.id = r.car_id
`;

// MariaDB returns BOOLEAN as 0 or 1
function mapReminder(row) {
  return { ...row, done: Boolean(row.done) };
}

async function getReminder(id, userId) {
  const [rows] = await pool.query(`${SELECT_REMINDER} WHERE r.id = ? AND r.user_id = ?`, [id, userId]);
  return rows.length ? mapReminder(rows[0]) : null;
}

// Checks :id and loads the deadline, or answers with 400 / 404
async function loadReminder(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return null;
  }
  const reminder = await getReminder(id, req.user.id);
  if (!reminder) {
    res.status(404).json({ error: "Reminder not found" });
    return null;
  }
  return reminder;
}

// GET /reminders  (optional: ?carId=2 for the deadlines of one car)
router.get("/", async (req, res) => {
  const params = [req.user.id];
  let where = "WHERE r.user_id = ?";
  if (req.query.carId !== undefined) {
    const carId = parseId(req.query.carId);
    if (!carId) return res.status(400).json({ error: "Invalid carId" });
    where += " AND r.car_id = ?";
    params.push(carId);
  }
  // Active first, then by date: the most urgent deadline is always on top
  const [rows] = await pool.query(
    `${SELECT_REMINDER} ${where} ORDER BY r.done ASC, r.expires ASC, r.id DESC`,
    params,
  );
  res.json(rows.map(mapReminder));
});

// GET /reminders/:id
router.get("/:id", async (req, res) => {
  const reminder = await loadReminder(req, res);
  if (reminder) res.json(reminder);
});

// POST /reminders
router.post("/", async (req, res) => {
  const { errors, data } = validateReminder(req.body ?? {});
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  // A deadline without a car is allowed; a car that is not yours is not
  if (data.car_id !== null && !(await userOwnsCar(data.car_id, req.user.id))) {
    return res.status(400).json({ error: "Car not found" });
  }

  // The question marks keep the data out of the SQL text: no SQL injection
  const [result] = await pool.query(
    `INSERT INTO reminders (user_id, car_id, title, type, expires, done, notes, cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      data.car_id ?? null,
      data.title,
      data.type,
      data.expires,
      data.done,
      data.notes ?? null,
      data.cost ?? null,
    ],
  );
  // Read it back with the JOIN, so the answer also has the car and category name
  res.status(201).json(await getReminder(result.insertId, req.user.id));
});

// PATCH /reminders/:id (partial update)
router.patch("/:id", async (req, res) => {
  const reminder = await loadReminder(req, res);
  if (!reminder) return;

  // current: an overdue date that is not changed is still accepted
  const { errors, data } = validateReminder(req.body ?? {}, { partial: true, current: reminder });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  if (data.car_id && !(await userOwnsCar(data.car_id, req.user.id))) {
    return res.status(400).json({ error: "Car not found" });
  }

  const columns = Object.keys(data); // only the columns accepted by validateReminder
  if (columns.length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }
  const set = columns.map((col) => `${col} = ?`).join(", ");
  await pool.query(`UPDATE reminders SET ${set} WHERE id = ? AND user_id = ?`, [
    ...columns.map((col) => data[col]),
    reminder.id,
    req.user.id,
  ]);
  res.json(await getReminder(reminder.id, req.user.id));
});

// DELETE /reminders/:id
router.delete("/:id", async (req, res) => {
  const reminder = await loadReminder(req, res);
  if (!reminder) return;
  await pool.query("DELETE FROM reminders WHERE id = ? AND user_id = ?", [reminder.id, req.user.id]);
  res.status(204).end();
});

export default router;