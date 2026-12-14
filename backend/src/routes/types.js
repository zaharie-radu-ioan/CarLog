import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /types: the categories of a deadline (ITP, RCA, Road tax, Service).
// They are the same for every user, so there is no WHERE user_id here.
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT id, code, name, name AS nume FROM types ORDER BY id");
  res.json(rows);
});

export default router;