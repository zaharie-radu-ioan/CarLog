import { Router } from "express";
import { pool } from "../db.js";
import { parseId } from "../validation.js";

const router = Router();

// Ownership rule: every query filters by req.user.id,
// the id from the token, never by a user_id sent by the client.

// Finds a document of the current user, or answers with 400 / 404
async function loadDocument(req, res, columns) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return null;
  }
  const [rows] = await pool.query(`SELECT ${columns} FROM documents WHERE id = ? AND user_id = ?`, [
    id,
    req.user.id,
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: "Document not found" });
    return null;
  }
  return rows[0];
}

// GET /documents/:id/file  (the file itself, to open it in the browser)
router.get("/:id/file", async (req, res) => {
  const doc = await loadDocument(req, res, "file_name, mime_type, content");
  if (!doc) return;
  res.set({
    "Content-Type": doc.mime_type,
    // inline: the browser shows a PDF or an image instead of downloading it
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(doc.file_name)}`,
    // the browser must not guess another type, and the file cannot run scripts
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox",
  });
  res.send(doc.content);
});

// DELETE /documents/:id
router.delete("/:id", async (req, res) => {
  const doc = await loadDocument(req, res, "id");
  if (!doc) return;
  await pool.query("DELETE FROM documents WHERE id = ? AND user_id = ?", [doc.id, req.user.id]);
  res.status(204).end();
});

export default router;