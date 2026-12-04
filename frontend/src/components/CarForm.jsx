import { useState } from "react";
import { FUELS, LIMITS } from "../constants.js";
import { normalizePlate } from "../utils/plates.js";
import styles from "./Form.module.css";

const EMPTY = { name: "", plate: "", vin: "", year: "", fuel: FUELS[0].value, km: "", notes: "" };

// Add or edit a car. current: the saved car when editing (the mileage cannot go down)
export default function CarForm({ initial = EMPTY, current = null, onSubmit, onCancel, submitLabel = "Add car", resetAfterSave = true }) {
  const [name, setName] = useState(initial.name);
  const [plate, setPlate] = useState(initial.plate);
  const [vin, setVin] = useState(initial.vin ?? "");
  const [year, setYear] = useState(String(initial.year));
  const [fuel, setFuel] = useState(initial.fuel);
  const [km, setKm] = useState(String(initial.km));
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const maxYear = new Date().getFullYear() + 1;

  function validate() {
    if (name.trim().length < 2) return "Write the make and model, e.g. Dacia Logan.";
    if (name.trim().length > LIMITS.nameMax) return `The name has at most ${LIMITS.nameMax} characters.`;
    if (!normalizePlate(plate)) return "The plate must look like B 123 ABC or CJ 45 XYZ.";
    if (vin.trim() !== "" && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin.trim().toUpperCase())) {
      return "The VIN has exactly 17 letters and digits, without I, O and Q.";
    }
    const y = Number(year);
    if (!Number.isInteger(y) || y < LIMITS.yearFirstCar || y > maxYear) {
      return `The year must be between ${LIMITS.yearFirstCar} and ${maxYear}.`;
    }
    const k = Number(km);
    if (km === "" || !Number.isInteger(k) || k < 0 || k > LIMITS.kmMax) return "The mileage is a whole number of km.";
    if (current && k < current.km) {
      return `The mileage cannot go down (it was ${current.km.toLocaleString("ro-RO")} km).`;
    }
    if (notes.trim().length > LIMITS.notesMax) return `The notes have at most ${LIMITS.notesMax} characters.`;
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError("");
    setSending(true);
    try {
      await onSubmit({
        name: name.trim(),
        plate: normalizePlate(plate),
        vin: vin.trim().toUpperCase(),
        year: Number(year),
        fuel,
        km: Number(km),
        notes: notes.trim(),
      });
      if (resetAfterSave) {
        setName("");
        setPlate("");
        setVin("");
        setYear("");
        setFuel(EMPTY.fuel);
        setKm("");
        setNotes("");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate data-testid="car-form">
      <div className={styles.row}>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="car-name">Make and model</label>
          <input
            className={styles.field}
            id="car-name"
            type="text"
            maxLength={LIMITS.nameMax}
            placeholder="Ex: Dacia Logan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="car-form-name"
          />
        </div>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="car-plate">Number plate</label>
          <input
            className={styles.field}
            id="car-plate"
            type="text"
            maxLength={12}
            placeholder="Ex: B 123 ABC"
            autoCapitalize="characters"
            value={plate}
            // the plate is written in capitals while typing
            onChange={(e) => setPlate(e.target.value.toUpperCase())}
            onBlur={() => setPlate((p) => normalizePlate(p) ?? p)}
            data-testid="car-form-plate"
          />
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="car-year">Year</label>
          <input
            className={styles.field}
            id="car-year"
            type="number"
            min={LIMITS.yearFirstCar}
            max={maxYear}
            placeholder="Ex: 2017"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            data-testid="car-form-year"
          />
        </div>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="car-fuel">Fuel</label>
          <select
            className={styles.field}
            id="car-fuel"
            value={fuel}
            onChange={(e) => setFuel(e.target.value)}
            data-testid="car-form-fuel"
          >
            {FUELS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="car-km">Mileage (km)</label>
          <input
            className={styles.field}
            id="car-km"
            type="number"
            min={current ? current.km : 0}
            step="1"
            placeholder="Ex: 142300"
            value={km}
            onChange={(e) => setKm(e.target.value)}
            data-testid="car-form-km"
          />
        </div>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="car-vin">VIN (optional)</label>
          <input
            className={styles.field}
            id="car-vin"
            type="text"
            maxLength={17}
            placeholder="17 characters, on the talon"
            value={vin}
            onChange={(e) => setVin(e.target.value.toUpperCase())}
            data-testid="car-form-vin"
          />
          <p className={styles.hint}>{vin.trim().length}/17</p>
        </div>
      </div>

      <label className={styles.label} htmlFor="car-notes">Notes (optional)</label>
      <textarea
        className={styles.field}
        id="car-notes"
        maxLength={LIMITS.notesMax}
        placeholder="Ex: tyre size 185/65 R15, winter tyres in the garage"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        data-testid="car-form-notes"
      />

      {error && (
        <p className={styles.error} role="alert" data-testid="car-form-error">
          {error}
        </p>
      )}

      <button className={styles.button} type="submit" disabled={sending} data-testid="car-form-submit">
        {sending ? "Saving..." : submitLabel}
      </button>
      {onCancel && (
        <button className={styles.cancel} type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  );
}