import { Router } from "express";
import { cars } from "../data.js";
import { parseId } from "../validation.js";

const router = Router();

// The cars are read-only for now: the app only lists them and shows one on the detail page

// GET /cars
router.get("/", (req, res) => {
  res.json(cars);
});

// GET /cars/:id
router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "Invalid id" });
  }
  const car = cars.find((c) => c.id === id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  res.json(car);
});

export default router;