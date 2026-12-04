import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CarForm from "../components/CarForm.jsx";
import DocumentList from "../components/DocumentList.jsx";
import DocumentUpload from "../components/DocumentUpload.jsx";
import ReminderForm from "../components/ReminderForm.jsx";
import ReminderList from "../components/ReminderList.jsx";
import {
  createReminder,
  deleteCar,
  deleteDocument,
  deleteReminder,
  fetchCar,
  fetchDocuments,
  fetchDocumentFile,
  fetchReminders,
  updateCar,
  updateReminder,
  uploadDocument,
} from "../api.js";
import { FUEL_LABELS, TYPE_LABELS } from "../constants.js";
import { daysLeft, status } from "../utils/dates.js";
import styles from "./CarDetailPage.module.css";

// Most urgent first, done at the end (like on the main list)
function byUrgency(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  return daysLeft(a.expires) - daysLeft(b.expires);
}

// "/cars/:id": everything about one car: its data, its deadlines and its papers
export default function CarDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [car, setCar] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // the page could not be loaded
  const [actionError, setActionError] = useState(null); // a toggle, delete or open failed
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let ignore = false;
    // The three requests leave at the same time
    Promise.all([fetchCar(id), fetchReminders(id), fetchDocuments(id)])
      .then(([carData, remindersData, documentsData]) => {
        if (!ignore) {
          setCar(carData);
          setReminders(remindersData);
          setDocuments(documentsData);
          setError(null);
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

  // ---------- The car ----------

  async function handleSaveCar(changes) {
    const updated = await updateCar(car.id, changes);
    setCar(updated);
    setEditing(false);
  }

  async function handleDeleteCar() {
    const ok = window.confirm(
      `Delete ${car.name} (${car.plate}) with its ${reminders.length} deadlines and ${documents.length} documents?`,
    );
    if (!ok) return;
    try {
      await deleteCar(car.id);
      navigate("/garage"); // the page of this car no longer exists
    } catch (err) {
      setActionError(err.message);
    }
  }

  // ---------- Deadlines of this car ----------

  async function handleAddReminder(reminder) {
    const created = await createReminder(reminder);
    setReminders((prev) => [...prev, created]);
    setAdding(false);
  }

  async function handleToggle(reminderId) {
    const reminder = reminders.find((r) => r.id === reminderId);
    try {
      const updated = await updateReminder(reminderId, { done: !reminder.done });
      setReminders((prev) => prev.map((r) => (r.id === reminderId ? updated : r)));
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function handleDeleteReminder(reminderId) {
    try {
      await deleteReminder(reminderId);
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
    } catch (err) {
      setActionError(err.message);
    }
  }

  // ---------- Documents ----------

  // reminderType: "rca", "itp" or "rovinieta" if the user also wants a deadline from the paper
  async function handleUpload(fields, reminderType) {
    const doc = await uploadDocument(car.id, fields);
    setDocuments((prev) => [doc, ...prev]);
    if (reminderType) {
      const created = await createReminder({
        title: `${TYPE_LABELS[reminderType]} ${car.name}`,
        type: reminderType,
        carId: car.id,
        expires: fields.validUntil,
        notes: `From the document "${doc.title}"`,
      });
      setReminders((prev) => [...prev, created]);
    }
  }

  async function handleOpen(doc) {
    // The tab is opened right away, on the click; browsers block tabs opened later
    const tab = window.open("", "_blank");
    try {
      const url = await fetchDocumentFile(doc.id);
      if (tab) tab.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      tab?.close();
      setActionError(err.message);
    }
  }

  async function handleDeleteDocument(doc) {
    if (!window.confirm(`Delete the document "${doc.title}"?`)) return;
    try {
      await deleteDocument(doc.id);
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err) {
      setActionError(err.message);
    }
  }

  // ---------- Page states ----------

  if (loading) {
    return (
      <p className="info" role="status" data-testid="loading">
        Loading the car...
      </p>
    );
  }

  if (error) {
    return (
      <section className={`panel surface ${styles.box}`}>
        <div className="error" role="alert" data-testid="error">
          <p>This car could not be loaded: {error}</p>
        </div>
        <Link to="/garage" className={styles.back}>Back to the garage</Link>
      </section>
    );
  }

  const active = reminders.filter((r) => !r.done);
  const overdue = active.filter((r) => status(r) === "overdue").length;
  const spent = reminders.filter((r) => r.done).reduce((sum, r) => sum + (r.cost ?? 0), 0);

  return (
    <div className={styles.stack} data-testid="car-detail">
      <section className={`panel surface ${styles.box}`}>
        <Link to="/garage" className={styles.back}>&larr; Back to the garage</Link>

        {editing ? (
          <>
            <h2 className="section-title">Edit car</h2>
            <CarForm
              initial={car}
              current={car}
              onSubmit={handleSaveCar}
              onCancel={() => setEditing(false)}
              submitLabel="Save"
              resetAfterSave={false}
            />
          </>
        ) : (
          <>
            <div className={styles.head}>
              <div>
                <h2 className={styles.title} data-testid="car-title">{car.name}</h2>
                <span className={styles.plate}>{car.plate}</span>
              </div>
              <div className={styles.actions}>
                <button className={styles.edit} type="button" onClick={() => setEditing(true)} data-testid="car-edit">
                  Edit
                </button>
                <button className="btn-danger" type="button" onClick={handleDeleteCar} data-testid="car-delete">
                  Delete car
                </button>
              </div>
            </div>

            <ul className={styles.stats}>
              <li className={overdue > 0 ? styles.bad : undefined}>
                <span>{overdue}</span> overdue
              </li>
              <li>
                <span>{active.length}</span> active deadlines
              </li>
              <li>
                <span>{documents.length}</span> documents
              </li>
              <li>
                <span>{spent.toLocaleString("ro-RO")}</span> lei spent
              </li>
            </ul>

            <dl className={styles.fields}>
              <dt>Year</dt>
              <dd>{car.year}</dd>
              <dt>Fuel</dt>
              <dd>{FUEL_LABELS[car.fuel]}</dd>
              <dt>Mileage</dt>
              <dd>{car.km.toLocaleString("ro-RO")} km</dd>
              <dt>VIN</dt>
              <dd className={styles.mono}>{car.vin || "Not added"}</dd>
              <dt>Notes</dt>
              <dd>{car.notes || "No notes"}</dd>
            </dl>
          </>
        )}
      </section>

      {actionError && (
        <div className="error" role="alert" data-testid="error">
          <p>{actionError}</p>
          <button className="btn-retry" type="button" onClick={() => setActionError(null)}>
            OK
          </button>
        </div>
      )}

      <section className="panel" aria-labelledby="car-deadlines">
        <div className={styles.sectionHead}>
          <h2 className="section-title" id="car-deadlines">Deadlines</h2>
          <button className={styles.edit} type="button" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
            {adding ? "Close" : "+ Add deadline"}
          </button>
        </div>
        {adding && (
          <div className={styles.formBox}>
            <ReminderForm cars={[car]} lockCar onSubmit={handleAddReminder} onCancel={() => setAdding(false)} />
          </div>
        )}
        <ReminderList
          reminders={[...reminders].sort(byUrgency)}
          cars={[car]}
          onToggle={handleToggle}
          onDelete={handleDeleteReminder}
        />
      </section>

      <section className="panel" aria-labelledby="car-documents">
        <h2 className="section-title" id="car-documents">Documents</h2>
        <div className={styles.docs}>
          <div className={`surface ${styles.uploadBox}`}>
            <DocumentUpload onUpload={handleUpload} />
          </div>
          <DocumentList documents={documents} onOpen={handleOpen} onDelete={handleDeleteDocument} />
        </div>
      </section>
    </div>
  );
}