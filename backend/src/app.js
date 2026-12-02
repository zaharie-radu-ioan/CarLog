import express from "express";
import cors from "cors";
import carsRouter from "./routes/cars.js";
import remindersRouter from "./routes/reminders.js";

const app = express();

// CORS: the browser blocks requests from :5173 to :3001
// unless the server says explicitly that it allows them
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));

// Turns the JSON body of the request into req.body
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/cars", carsRouter);
app.use("/reminders", remindersRouter);

// Unknown route
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Central error handling (Express 5 also sends async errors here)
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? "Internal error" : err.message });
});

export default app;