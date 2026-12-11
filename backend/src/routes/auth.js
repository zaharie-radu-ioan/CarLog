import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MAX = 100;
const PASSWORD_MIN = 8;
const BCRYPT_COST = 10;

function createToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "2h" },
  );
}

// The password hash never leaves the server
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

// POST /auth/register  (the body fields are nume, email, parola, as the guide asks)
router.post("/register", async (req, res) => {
  const name = String(req.body?.nume ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.parola ?? "");

  if (!name) return res.status(400).json({ error: "Name is required" });
  if (name.length > NAME_MAX) return res.status(400).json({ error: `Name has at most ${NAME_MAX} characters` });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Invalid email" });
  if (password.length < PASSWORD_MIN) {
    return res.status(400).json({ error: `The password needs at least ${PASSWORD_MIN} characters` });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  try {
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, passwordHash],
    );
    const user = { id: result.insertId, name, email };
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    throw err;
  }
});

// POST /auth/login
router.post("/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.parola ?? "");

  const [rows] = await pool.query(
    "SELECT id, name, email, password_hash FROM users WHERE email = ?",
    [email],
  );
  const user = rows[0];

  // The same message for an unknown email and for a wrong password
  const ok = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!ok) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  res.json({ token: createToken(user), user: publicUser(user) });
});

// GET /auth/me (checks the token and returns the current user)
router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await pool.query("SELECT id, name, email FROM users WHERE id = ?", [req.user.id]);
  if (rows.length === 0) {
    return res.status(401).json({ error: "The user no longer exists" });
  }
  res.json(rows[0]);
});

export default router;