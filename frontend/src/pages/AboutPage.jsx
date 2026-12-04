import styles from "./AboutPage.module.css";

// A static page that describes the app
export default function AboutPage() {
  return (
    <section className={`panel surface ${styles.about}`}>
      <h2 className="section-title">About CarLog</h2>
      <p>
        CarLog keeps track of the deadlines and services of your cars: ITP, RCA
        insurance, road tax and service work. It shows what expires next and what
        is already done, built step by step during the semester for the Web
        Technologies project.
      </p>
      <p>
        Every car has its own page in the garage: its data (plate, VIN, year, mileage), its deadlines,
        what was spent on it and its papers (talon, CIV, RCA policy, invoices), uploaded as PDF or photo.
        A policy with an expiry date can also create the deadline for you.
      </p>
      <p>Stack: React, Vite, React Router, Node.js, Express, MariaDB in Docker.</p>
    </section>
  );
}