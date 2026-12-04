import mysql from "mysql2/promise";

export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "carlog",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "carlog",
  charset: "utf8mb4",
  dateStrings: true,
  decimalNumbers: true,
  waitForConnections: true,
  connectionLimit: 10,
});

export const DEMO_USER_ID = 1;

export async function userOwnsCar(carId, userId) {
  const [rows] = await pool.query("SELECT id FROM cars WHERE id = ? AND user_id = ?", [carId, userId]);
  return rows.length > 0;
}