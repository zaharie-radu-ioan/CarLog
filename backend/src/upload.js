import multer from "multer";

// Uploads of car documents: scans and photos of the registration, the policy, invoices.
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

// The file stays in memory (req.file.buffer) and is saved in the database by the route
export const uploadFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 10 },
  fileFilter(req, file, cb) {
    if (!ALLOWED.includes(file.mimetype)) {
      const err = new Error("Only PDF, JPG, PNG or WEBP files are accepted");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
}).single("file");

// The type sent by the browser can be faked, so the first bytes of the file are checked too.
// Returns the real type, or null if the content is not one of the accepted formats.
export function detectType(buffer) {
  const starts = (bytes, offset = 0) => bytes.every((b, i) => buffer[offset + i] === b);
  if (starts([0x25, 0x50, 0x44, 0x46])) return "application/pdf"; // %PDF
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp"; // RIFF....WEBP
  return null;
}

// Keeps only the name (no folders), without characters that break a download header
export function cleanFileName(name) {
  const base = String(name || "document").split(/[\\/]/).pop();
  const clean = base.replace(/[\u0000-\u001f"]/g, "").trim();
  return (clean || "document").slice(0, 255);
}