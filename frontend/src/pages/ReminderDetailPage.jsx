import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReminderForm from "../components/ReminderForm.jsx";
import { deleteReminder, fetchCars, fetchReminder, updateReminder } from "../api.js";
import { FUEL_LABELS, STATUS_LABELS, TYPE_BADGES, TYPE_LABELS } from "../constants.js";
import { daysLeft, formatDate, relativeDays, status } from "../utils/dates.js";
import styles from "./ReminderDetailPage.module.css";

// The page of one deadline: /reminders/3. Two modes: showing it, or the form that edits it.
export default function ReminderDetailPage() {
  const { id } = useParams(); // text from the address, e.g. "3"
  const navigate = useNavigate();
  const [reminder, setReminder] = useState(null);
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);

  // Runs again when the id in the address changes ([id], not [])
  useEffect(() => {
    let ignore = false;
    // The deadline and the cars (for the edit form) leave at the same time
    Promise.all([fetchReminder(id), fetchCars()])
      .then(([reminderData, carsData]) => {
        if (!ignore) {
          setReminder(reminderData);
          setCars(carsData);
          setError(null); // an error from a previous id is no longer true
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  // "Update" from CRUD: PATCH, then show what the server saved
  async function handleSave(changes) {
    const updated = await updateReminder(reminder.id, changes);
    setReminder(updated);
    setEditing(false);
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${reminder.title}"?`)) return;
    try {
      await deleteReminder(reminder.id);
      navigate("/"); // back to the list, this page no longer exists
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <p className="info" role="status" data-testid="loading">
        Loading the deadline...
      </p>
    );
  }

  // For /reminders/999 the server answers 404 and we show a message, not an empty page
  if (error && !reminder) {
    return (
      <section className={`panel surface ${styles.detail}`}>
        <div className="error" role="alert" data-testid="error">
          <p>This deadline could not be loaded: {error}</p>
        </div>
        <Link to="/" className={styles.back}>
          Back to the list
        </Link>
      </section>
    );
  }

  const state = status(reminder);
  const days = daysLeft(reminder.expires);
  const car = cars.find((c) => c.id === reminder.carId);

  if (editing) {
    return (
      <section className={`panel surface ${styles.detail} ${styles[state]}`} data-testid="detail">
        <Link to="/" className={styles.back}>
          &larr; Back to the list
        </Link>
        <h2 className="section-title">Edit deadline</h2>
        <ReminderForm
          cars={cars}
          initial={reminder}
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
          submitLabel="Save"
          resetAfterSave={false}
          showStatus
        />
      </section>
    );
  }

  return (
    <section className={`panel surface ${styles.detail} ${styles[state]}`} data-testid="detail">
      <Link to="/" className={styles.back}>
        &larr; Back to the list
      </Link>

      <div className={styles.head}>
        <div>
          <h2 className={styles.title} data-testid="detail-title">
            {reminder.title}
          </h2>
          {/* typeName comes from the JOIN with the types table */}
          <span className={`badge ${TYPE_BADGES[reminder.type]}`}>{reminder.typeName ?? TYPE_LABELS[reminder.type]}</span>
        </div>

        {/* The big number, like on the card */}
        <p className={styles.days}>
          {reminder.done ? (
            <span className={styles.daysNumber}>Done</span>
          ) : (
            <>
              <span className={styles.daysNumber}>{Math.abs(days)}</span>
              {days < 0 ? "days overdue" : days === 1 ? "day left" : "days left"}
            </>
          )}
        </p>
      </div>

      {/* A definition list: dt is the name of the field, dd its value */}
      <dl className={styles.fields}>
        <dt>Status</dt>
        <dd>{STATUS_LABELS[state]}</dd>

        <dt>Expires on</dt>
        <dd>
          <time dateTime={reminder.expires}>{formatDate(reminder.expires)}</time> ({relativeDays(days)})
        </dd>

        {/* carName and carPlate come from the server, through the JOIN with cars */}
        <dt>Car</dt>
        <dd>
          {reminder.carId === null ? (
            "No car"
          ) : (
            <>
              <Link to={`/cars/${reminder.carId}`}>{reminder.carName}</Link>
              <span className={styles.plate}>{reminder.carPlate}</span>
            </>
          )}
        </dd>

        {car && (
          <>
            <dt>Car details</dt>
            <dd>
              {car.year} · {FUEL_LABELS[car.fuel]} · {car.km.toLocaleString("ro-RO")} km
            </dd>
          </>
        )}

        <dt>Cost</dt>
        <dd>{reminder.cost !== null ? `${reminder.cost.toLocaleString("ro-RO")} lei` : "Not added"}</dd>

        <dt>Notes</dt>
        <dd>{reminder.notes || "No notes"}</dd>

        <dt>Added on</dt>
        <dd>{formatDate(reminder.createdAt.slice(0, 10))}</dd>
      </dl>

      {error && (
        <div className={`error ${styles.actionError}`} role="alert" data-testid="error">
          <p>{error}</p>
        </div>
      )}

      <div className={styles.actions}>
        <button className={styles.edit} type="button" onClick={() => setEditing(true)} data-testid="detail-edit">
          Edit
        </button>
        <button className="btn-danger" type="button" onClick={handleDelete} data-testid="detail-delete">
          Delete
        </button>
      </div>
    </section>
  );
}