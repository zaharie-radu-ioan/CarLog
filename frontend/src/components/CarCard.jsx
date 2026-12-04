import { Link } from "react-router-dom";
import { FUEL_LABELS } from "../constants.js";
import { daysLeft, relativeDays } from "../utils/dates.js";
import styles from "./CarCard.module.css";

// One car in the garage. The whole card is a link to the car's page.
// The summary numbers (activeCount, nextExpires...) come from the server, computed with SQL.
export default function CarCard({ car }) {
  const days = car.nextExpires ? daysLeft(car.nextExpires) : null;
  const state = car.overdueCount > 0 ? "overdue" : days !== null && days <= 30 ? "soon" : "ok";

  return (
    <li className={`${styles.card} ${styles[state]}`} data-testid="car" data-id={car.id}>
      <Link to={`/cars/${car.id}`} className={styles.link} data-testid="car-link">
        <div className={styles.head}>
          <h3 className={styles.name}>{car.name}</h3>
          <span className={styles.plate}>{car.plate}</span>
        </div>
        <p className={styles.meta}>
          {car.year} · {FUEL_LABELS[car.fuel]} · {car.km.toLocaleString("ro-RO")} km
        </p>

        <p className={styles.status}>
          {car.overdueCount > 0
            ? `${car.overdueCount} overdue`
            : days === null
              ? "Nothing due"
              : `Next deadline ${relativeDays(days)}`}
        </p>

        <dl className={styles.stats}>
          <div>
            <dt>Active</dt>
            <dd>{car.activeCount}</dd>
          </div>
          <div>
            <dt>Documents</dt>
            <dd>{car.documentCount}</dd>
          </div>
          <div>
            <dt>Spent</dt>
            <dd>{car.spent.toLocaleString("ro-RO")} lei</dd>
          </div>
        </dl>
      </Link>
    </li>
  );
}