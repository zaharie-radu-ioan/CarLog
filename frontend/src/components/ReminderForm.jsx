import { useState } from "react";
import { LIMITS, TYPES, TYPE_LABELS } from "../constants.js";
import { addMonthsISO, checkFutureDate, maxDateISO, todayISO } from "../utils/dates.js";
import styles from "./Form.module.css";

const EMPTY = { title: "", carId: "", type: TYPES[0].value, expires: "", cost: null, notes: "", done: false };

// Quick buttons for the due date: ITP and RCA are usually for 1 year
const QUICK_DATES = [
  { months: 1, label: "+1 month" },
  { months: 6, label: "+6 months" },
  { months: 12, label: "+1 year" },
  { months: 24, label: "+2 years" },
];

// Controlled form, used both for adding (list and car page) and for editing (detail page).
// initial:     the values the fields start with (a saved deadline when editing)
// onSubmit:    receives the data; the form does not know if it adds or edits
// lockCar:     the car cannot be changed (on the car page)
// showStatus:  shows the "Done" checkbox (only when editing)
export default function ReminderForm({
  cars,
  initial = EMPTY,
  onSubmit,
  onCancel,
  submitLabel = "Add deadline",
  resetAfterSave = true,
  showStatus = false,
  lockCar = false,
}) {
  const [title, setTitle] = useState(initial.title);
  const [carId, setCarId] = useState(initial.carId ? String(initial.carId) : "");
  const [type, setType] = useState(initial.type);
  const [expires, setExpires] = useState(initial.expires);
  // numbers are kept as text while typing ("12." is not a number yet)
  const [cost, setCost] = useState(initial.cost === null || initial.cost === undefined ? "" : String(initial.cost));
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [done, setDone] = useState(initial.done);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  // Until the user picks a car, the first car from the server is selected
  const selectedCar = carId || (cars.length > 0 ? String(cars[0].id) : "");
  const car = cars.find((c) => String(c.id) === selectedCar);
  // A title suggestion, e.g. "ITP Dacia Logan"
  const suggestion = car ? `${TYPE_LABELS[type]} ${car.name}` : "";
  // A saved date in the past can stay as it is, a new one cannot
  const minDate = initial.expires && initial.expires < todayISO() ? initial.expires : todayISO();

  function validate() {
    const t = title.trim();
    if (t === "") return "The title is required.";
    if (t.length > LIMITS.titleMax) return `The title has at most ${LIMITS.titleMax} characters.`;
    if (selectedCar === "") return "Pick a car. Add one in the garage first.";
    const dateError = checkFutureDate(expires, initial.expires);
    if (dateError) return dateError;
    if (cost !== "") {
      const value = Number(cost);
      if (!Number.isFinite(value) || value < 0 || value > LIMITS.costMax) {
        return `The cost must be between 0 and ${LIMITS.costMax.toLocaleString("ro-RO")} lei.`;
      }
      if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-6) return "The cost has at most 2 decimals.";
    }
    if (notes.trim().length > LIMITS.notesMax) return `The notes have at most ${LIMITS.notesMax} characters.`;
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stops the page from reloading
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError("");
    setSending(true);
    try {
      await onSubmit({
        title: title.trim(),
        type,
        carId: Number(selectedCar),
        expires,
        done,
        notes: notes.trim(),
        cost: cost === "" ? null : Number(cost),
      });
      // Cleared only after the server saved the item
      if (resetAfterSave) {
        setTitle("");
        setType(EMPTY.type);
        setExpires("");
        setCost("");
        setNotes("");
        setDone(false);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate data-testid="form">
      <label className={styles.label} htmlFor="title">Title</label>
      <input
        className={styles.field}
        type="text"
        id="title"
        name="title"
        maxLength={LIMITS.titleMax}
        placeholder={suggestion ? `Ex: ${suggestion}` : "Ex: Renew ITP"}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-invalid={Boolean(error)}
        data-testid="form-title"
      />
      {title === "" && suggestion && (
        <div className={styles.chips}>
          <button type="button" className={styles.chip} onClick={() => setTitle(suggestion)}>
            Use “{suggestion}”
          </button>
        </div>
      )}

      <div className={styles.row}>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="car">Car</label>
          <select
            className={styles.field}
            id="car"
            name="car"
            value={selectedCar}
            onChange={(e) => setCarId(e.target.value)}
            disabled={cars.length === 0 || lockCar}
            data-testid="form-carId"
          >
            {cars.length === 0 && <option value="">No cars in the garage</option>}
            {cars.map((c) => (
              <option key={c.id} value={c.id}>{c.name}, {c.plate}</option>
            ))}
          </select>
        </div>

        <div className={styles.group}>
          <label className={styles.label} htmlFor="type">Type</label>
          <select
            className={styles.field}
            id="type"
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            data-testid="form-type"
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="date">Due date</label>
          {/* min and max also stop the calendar from offering past days */}
          <input
            className={styles.field}
            type="date"
            id="date"
            name="date"
            min={minDate}
            max={maxDateISO()}
            value={expires}
            onChange={(e) => setExpires(e.target.value)}
            data-testid="form-expires"
          />
          <div className={styles.chips}>
            {QUICK_DATES.map((q) => (
              <button key={q.months} type="button" className={styles.chip} onClick={() => setExpires(addMonthsISO(q.months))}>
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.group}>
          <label className={styles.label} htmlFor="cost">Cost (lei, optional)</label>
          <input
            className={styles.field}
            type="number"
            id="cost"
            name="cost"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Ex: 1150"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            data-testid="form-cost"
          />
          <p className={styles.hint}>What the policy, ITP or service cost. Done items add up per car.</p>
        </div>
      </div>

      <label className={styles.label} htmlFor="notes">Notes (optional)</label>
      <textarea
        className={styles.field}
        id="notes"
        name="notes"
        maxLength={LIMITS.notesMax}
        placeholder="Ex: 5W-30 oil, oil and air filter"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        data-testid="form-notes"
      />

      {showStatus && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={done}
            onChange={(e) => setDone(e.target.checked)}
            data-testid="form-done"
          />
          Done
        </label>
      )}

      {error && (
        <p className={styles.error} role="alert" data-testid="form-error">
          {error}
        </p>
      )}

      <button className={styles.button} type="submit" disabled={sending || cars.length === 0} data-testid="form-submit">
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