import { useEffect, useState } from "react";
import CarCard from "../components/CarCard.jsx";
import CarForm from "../components/CarForm.jsx";
import { createCar, fetchCars } from "../api.js";
import styles from "./GaragePage.module.css";

// "/garage": all the cars, and the form that adds a new one
export default function GaragePage() {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetchCars()
      .then((data) => {
        if (!ignore) setCars(data);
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
  }, []);

  async function handleAdd(car) {
    const created = await createCar(car);
    setCars((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    setShowForm(false);
  }

  const totalSpent = cars.reduce((sum, c) => sum + c.spent, 0);
  const overdue = cars.reduce((sum, c) => sum + c.overdueCount, 0);

  return (
    <div className={styles.stack}>
      <section className="panel" aria-labelledby="garage-title">
        <div className={styles.head}>
          <h2 className="section-title" id="garage-title">My garage</h2>
          <button
            className={styles.addButton}
            type="button"
            onClick={() => setShowForm((v) => !v)}
            aria-expanded={showForm}
            data-testid="garage-add"
          >
            {showForm ? "Close" : "+ Add a car"}
          </button>
        </div>

        {showForm && (
          <div className={styles.formBox}>
            <CarForm onSubmit={handleAdd} onCancel={() => setShowForm(false)} />
          </div>
        )}

        {loading && (
          <p className="info" role="status" data-testid="loading">
            Opening the garage...
          </p>
        )}
        {error && (
          <div className="error" role="alert" data-testid="error">
            <p>The garage could not be loaded: {error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            <p className={styles.summary}>
              {cars.length} {cars.length === 1 ? "car" : "cars"} · {overdue} overdue ·{" "}
              {totalSpent.toLocaleString("ro-RO")} lei spent
            </p>
            {cars.length === 0 ? (
              <p className="empty" data-testid="empty">
                The garage is empty. Add your first car to keep its papers and deadlines here.
              </p>
            ) : (
              <ul className={styles.grid}>
                {cars.map((car) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}