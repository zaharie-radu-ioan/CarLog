import { Router } from "express";
import { DEMO_USER_ID, pool } from "../db.js";
import { cleanFileName, detectType, uploadFile } from "../upload.js";
import { parseId, todayISO, validateCar, validateDocument } from "../validation.js";

const router = Router();

// The garage. Every car comes with a short summary of its deadlines and documents.
// LEFT JOIN keeps the cars that have no deadlines or no documents yet (their counts are 0).
// The two summaries are grouped in subqueries, so the joins do not multiply the rows.
const SELECT_CAR = `
  SELECT c.id, c.name, c.plate, c.vin, c.year, c.fuel, c.km, c.notes,
         c.created_at AS createdAt,
         COALESCE(r.activeCount, 0) AS activeCount,
         COALESCE(r.overdueCount, 0) AS overdueCount,
         r.nextExpires,
         COALESCE(r.spent, 0) AS spent,
         COALESCE(d.documentCount, 0) AS documentCount
  FROM cars c
  LEFT JOIN (
    SELECT car_id,
           SUM(done = 0) AS activeCount,
           SUM(done = 0 AND expires < ?) AS overdueCount,
           MIN(CASE WHEN done = 0 THEN expires END) AS nextExpires,
           SUM(CASE WHEN done = 1 THEN cost ELSE 0 END) AS spent
    FROM reminders
    GROUP BY car_id
  ) r ON r.car_id = c.id
  LEFT JOIN (
    SELECT car_id, COUNT(*) AS documentCount
    FROM documents
    GROUP BY car_id
  ) d ON d.car_id = c.id
`;

// SUM() comes back as a decimal; the counters are whole numbers
function mapCar(row) {
  return {
    ...row,
    activeCount: Number(row.activeCount),
    overdueCount: Number(row.overdueCount),
    spent: Number(row.spent),
    documentCount: Number(row.documentCount),
  };
}

async function getCar(id, userId) {
  const [rows] = await pool.query(`${SELECT_CAR} WHERE c.id = ? AND c.user_id = ?`, [todayISO(), id, userId]);
  return rows.length ? mapCar(rows[0]) : null;
}

// Checks :id and loads the car, or answers with 400 / 404
async function loadCar(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return null;
  }
  const car = await getCar(id, DEMO_USER_ID);
  if (!car) {
    res.status(404).json({ error: "Car not found" });
    return null;
  }
  return car;
}

// GET /cars
router.get("/", async (req, res) => {
  const [rows] = await pool.query(`${SELECT_CAR} WHERE c.user_id = ? ORDER BY c.name, c.id`, [
    todayISO(),
    DEMO_USER_ID,
  ]);
  res.json(rows.map(mapCar));
});

// GET /cars/:id
router.get("/:id", async (req, res) => {
  const car = await loadCar(req, res);
  if (car) res.json(car);
});

// POST /cars
router.post("/", async (req, res) => {
  const { errors, data } = validateCar(req.body ?? {});
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  const [result] = await pool.query(
    `INSERT INTO cars (user_id, name, plate, vin, year, fuel, km, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [DEMO_USER_ID, data.name, data.plate, data.vin ?? null, data.year, data.fuel, data.km, data.notes ?? null],
  );
  res.status(201).json(await getCar(result.insertId, DEMO_USER_ID));
});

// PATCH /cars/:id (partial update; the mileage can only go up)
router.patch("/:id", async (req, res) => {
  const car = await loadCar(req, res);
  if (!car) return;
  const { errors, data } = validateCar(req.body ?? {}, { partial: true, current: car });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  const columns = Object.keys(data); // only the columns accepted by validateCar
  if (columns.length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }
  const set = columns.map((col) => `${col} = ?`).join(", ");
  await pool.query(`UPDATE cars SET ${set} WHERE id = ? AND user_id = ?`, [
    ...columns.map((col) => data[col]),
    car.id,
    DEMO_USER_ID,
  ]);
  res.json(await getCar(car.id, DEMO_USER_ID));
});

// DELETE /cars/:id (ON DELETE CASCADE also removes its deadlines and documents)
router.delete("/:id", async (req, res) => {
  const car = await loadCar(req, res);
  if (!car) return;
  await pool.query("DELETE FROM cars WHERE id = ? AND user_id = ?", [car.id, DEMO_USER_ID]);
  res.status(204).end();
});

// ---------- Documents of one car ----------

// Everything except the file itself (content), which can be a few MB
const SELECT_DOCUMENT_INFO = `
  SELECT id, car_id AS carId, kind, title, valid_until AS validUntil,
         file_name AS fileName, mime_type AS mimeType, size, created_at AS createdAt
  FROM documents
`;

// GET /cars/:id/documents
router.get("/:id/documents", async (req, res) => {
  const car = await loadCar(req, res);
  if (!car) return;
  const [rows] = await pool.query(
    `${SELECT_DOCUMENT_INFO} WHERE car_id = ? AND user_id = ? ORDER BY created_at DESC, id DESC`,
    [car.id, DEMO_USER_ID],
  );
  res.json(rows);
});

// POST /cars/:id/documents  (multipart/form-data: file + kind, title, validUntil)
router.post("/:id/documents", uploadFile, async (req, res) => {
  const car = await loadCar(req, res);
  if (!car) return;
  if (!req.file) {
    return res.status(400).json({ error: "Choose a file to upload" });
  }
  const { errors, data } = validateDocument(req.body ?? {});
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  const type = detectType(req.file.buffer);
  if (!type) {
    return res.status(400).json({ error: "The file is not a real PDF, JPG, PNG or WEBP" });
  }
  // multer reads the file name as latin1; this gets the Romanian letters back
  const fileName = cleanFileName(Buffer.from(req.file.originalname, "latin1").toString("utf8"));

  const [result] = await pool.query(
    `INSERT INTO documents (user_id, car_id, kind, title, valid_until, file_name, mime_type, size, content)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [DEMO_USER_ID, car.id, data.kind, data.title, data.valid_until, fileName, type, req.file.size, req.file.buffer],
  );
  const [rows] = await pool.query(`${SELECT_DOCUMENT_INFO} WHERE id = ?`, [result.insertId]);
  res.status(201).json(rows[0]);
});

export default router;