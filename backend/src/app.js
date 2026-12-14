import express from "express";
import cors from "cors";
import multer from "multer";
import carsRouter from "./routes/cars.js";
import remindersRouter from "./routes/reminders.js";
import documentsRouter from "./routes/documents.js";
import authRouter from "./routes/auth.js";
import typesRouter from "./routes/types.js";
import { requireAuth } from "./middleware/auth.js";
import { MAX_FILE_SIZE } from "./upload.js";

const app = express();

// CORS: the browser blocks requests from :5173 to :3001
// unless the server says explicitly that it allows them
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));

// Turns the JSON body of the request into req.body
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);

// The categories (deadline types) are the same for everyone, so they need no token
app.use("/types", typesRouter);

// Everything below needs a valid token: every car, deadline and document belongs to a user
app.use("/cars", requireAuth, carsRouter);
app.use("/reminders", requireAuth, remindersRouter);
app.use("/documents", requireAuth, documentsRouter);

// Unknown route
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Central error handling (Express 5 also sends async errors here)
app.use((err, req, res, next) => {
  // Invalid foreign key, e.g. a car_id that does not exist
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "Car not found" });
  }
  // UNIQUE broken: the same plate or VIN twice in your garage
  if (err.code === "ER_DUP_ENTRY") {
    const field = err.message.includes("vin") ? "VIN" : "plate";
    return res.status(409).json({ error: `You already have a car with this ${field}` });
  }
  // Upload problems (file too big, too many files)
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: `The file is larger than ${MAX_FILE_SIZE / 1024 / 1024} MB` });
    }
    return res.status(400).json({ error: err.message });
  }
  // Broken JSON in the body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The body is not valid JSON" });
  }
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? "Internal error" : err.message });
});

export default app;