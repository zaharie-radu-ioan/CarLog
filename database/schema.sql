SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS carlog
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE carlog;

DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS reminders;
DROP TABLE IF EXISTS cars;
DROP TABLE IF EXISTS types;
DROP TABLE IF EXISTS users;

-- Accounts. The password is saved only as a bcrypt hash, never as text.
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- The garage: every car belongs to one user.
-- Must match backend/src/validation.js and frontend/src/constants.js (FUELS).
CREATE TABLE cars (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  name VARCHAR(60) NOT NULL,
  plate VARCHAR(12) NOT NULL,
  vin CHAR(17) NULL,
  year SMALLINT UNSIGNED NOT NULL,
  fuel ENUM('petrol', 'diesel', 'hybrid', 'electric', 'lpg') NOT NULL DEFAULT 'petrol',
  km INT UNSIGNED NOT NULL DEFAULT 0,
  notes VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cars_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  -- the same plate cannot be added twice by the same user
  CONSTRAINT uq_cars_user_plate UNIQUE (user_id, plate),
  CONSTRAINT uq_cars_user_vin UNIQUE (user_id, vin)
);

-- The categories of a deadline. The same for every user, so they have no user_id.
-- code must match backend/src/validation.js (TYPES) and frontend/src/constants.js.
CREATE TABLE types (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(50) NOT NULL
);

INSERT INTO types (id, code, name) VALUES
  (1, 'itp', 'ITP'),
  (2, 'rca', 'RCA'),
  (3, 'rovinieta', 'Road tax'),
  (4, 'revizie', 'Service');

-- Deadlines and services. Deleting a car deletes its deadlines too.
-- car_id can be NULL: a deadline that is not tied to a car yet.
CREATE TABLE reminders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  car_id INT UNSIGNED NULL,
  title VARCHAR(100) NOT NULL,
  type VARCHAR(20) NOT NULL,
  expires DATE NOT NULL,
  done BOOLEAN NOT NULL DEFAULT FALSE,
  notes VARCHAR(500) NULL,
  cost DECIMAL(10, 2) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reminders_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_reminders_car
    FOREIGN KEY (car_id) REFERENCES cars (id) ON DELETE CASCADE,
  CONSTRAINT fk_reminders_type
    FOREIGN KEY (type) REFERENCES types (code),
  INDEX idx_reminders_user (user_id)
);

-- Scanned papers of a car (registration, insurance policy, invoices...).
-- The file itself is kept in the database, so "docker compose down -v" resets it too.
CREATE TABLE documents (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  car_id INT UNSIGNED NOT NULL,
  kind ENUM('registration', 'civ', 'insurance', 'itp', 'road_tax', 'invoice', 'other')
    NOT NULL DEFAULT 'other',
  title VARCHAR(100) NOT NULL,
  valid_until DATE NULL,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size INT UNSIGNED NOT NULL,
  content MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_documents_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_documents_car
    FOREIGN KEY (car_id) REFERENCES cars (id) ON DELETE CASCADE,
  INDEX idx_documents_car (car_id)
);

-- ---------- Seed data ----------

-- Demo users, the password for both is: parola123 (bcrypt hash, cost 10)
INSERT INTO users (id, name, email, password_hash) VALUES
  (1, 'Ana Demo', 'ana@carlog.local',
     '$2b$10$KR01I1UZPTN7pNJ.0ohHcONx8TZ6PxmrnDEwFZltRI1zucpe5MxPS'),
  (2, 'Bogdan Demo', 'bogdan@carlog.local',
     '$2b$10$KR01I1UZPTN7pNJ.0ohHcONx8TZ6PxmrnDEwFZltRI1zucpe5MxPS');

-- Different cars and deadlines for each user, so the separation of data can be seen.
-- Ana (user 1) has cars 1 and 2, Bogdan (user 2) has car 3.
INSERT INTO cars (id, user_id, name, plate, vin, year, fuel, km, notes) VALUES
  (1, 1, 'Dacia Logan', 'B 123 ABC', 'UU1LSDAAH58123456', 2017, 'petrol', 142300, 'Winter tyres in the garage'),
  (2, 1, 'Volkswagen Golf', 'CJ 45 XYZ', 'WVWZZZ1KZ6W123456', 2015, 'diesel', 176800, NULL),
  (3, 2, 'Skoda Octavia', 'IS 07 BOG', NULL, 2019, 'diesel', 98500, NULL);


INSERT INTO reminders (user_id, car_id, title, type, expires, done, notes, cost) VALUES
  (1, 1, 'ITP Dacia Logan', 'itp', CURDATE() - INTERVAL 14 DAY, FALSE, NULL, NULL),
  (1, 1, 'RCA Dacia Logan', 'rca', CURDATE() + INTERVAL 87 DAY, TRUE, 'Policy paid for 12 months', 1150.00),
  (1, 1, 'Rovinietă Dacia Logan', 'rovinieta', CURDATE() + INTERVAL 9 DAY, FALSE, NULL, NULL),
  (1, 1, 'Oil change Dacia Logan', 'revizie', CURDATE() - INTERVAL 3 DAY, FALSE,
     '5W-30 oil, oil and air filter, at 142 300 km', NULL),
  (1, 2, 'RCA Volkswagen Golf', 'rca', CURDATE() + INTERVAL 21 DAY, FALSE, NULL, NULL),
  (1, 2, 'Rovinietă Volkswagen Golf', 'rovinieta', CURDATE() + INTERVAL 37 DAY, FALSE, NULL, NULL),
  (1, 2, 'ITP Volkswagen Golf', 'itp', CURDATE() + INTERVAL 196 DAY, TRUE, NULL, 210.00),
  (1, 2, 'Timing belt Volkswagen Golf', 'revizie', CURDATE() + INTERVAL 73 DAY, FALSE,
     'Belt and water pump, due at 180 000 km', NULL),
  (2, 3, 'ITP Skoda Octavia', 'itp', CURDATE() + INTERVAL 45 DAY, FALSE, NULL, NULL),
  (2, 3, 'RCA Skoda Octavia', 'rca', CURDATE() + INTERVAL 5 DAY, FALSE, NULL, NULL);