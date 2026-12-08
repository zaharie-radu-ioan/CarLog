# Stage 10: AI log

## Tools

- Claude (claude.ai)

## Conversations

- Claude

## Key requests

### 1. Adapting the stage 10 guide to CarLog

- Asked: whether the guide's second table (`categorii`) can be `cars` in my app, and how to keep the dates in the sample data from going stale.
- Got: `docker-compose.yml` and `.env.example` (database `carlog`, user `carlog`, not root), `database/schema.sql` with
  four tables: `users`, `cars`, `reminders`, `documents`. The guide's second table (`categorii`) became `cars`, so
  `tw.json` has `"categories": "cars"`. `type`, `fuel` and `kind` are ENUM, `done` is BOOLEAN, and a car's deadlines
  and documents are deleted with it (`ON DELETE CASCADE`). The seed dates are relative to `CURDATE()`, so the demo
  always has overdue, soon and done items.
- Changed or rejected: nothing.

### 2. Backend on the database

- Asked: what changes in the routes when the data comes from the database, and how to keep the queries safe.
- Got: `db.js` with the connection pool (`dateStrings` so dates stay "YYYY-MM-DD"), `server.js` that checks the
  database before starting, `routes/reminders.js` with a LEFT JOIN that adds `carName` and `carPlate`, `routes/cars.js`
  with full CRUD and a summary per car (LEFT JOIN + GROUP BY), `routes/documents.js` and `upload.js` (multer) for the
  files. Every query uses `?` parameters; in PATCH the column names come from the validated keys, not from the client.
- Changed or rejected: nothing.

### 3. Making the app more useful

- Asked: how the app could have a garage zone where I add my cars and keep their papers, and how to stop a due date from being in the past.
- Got: the `/garage` and `/cars/:id` pages, document upload (PDF/JPG/PNG/WEBP, max 5 MB, checked by the first bytes of
  the file), "valid until" on documents that can also create the deadline, the cost of each deadline and the total
  spent per car. Validation on both sides: no due date in the past (a saved overdue date may stay), Romanian plate
  format with county codes, VIN, mileage that cannot go down, the same plate only once (409).
- Changed or rejected: nothing.

### 4. Edit and delete on the detail page

- Asked: how to add editing, since the app could add, toggle and delete a deadline, but not change it.
- Got: `ReminderForm` now takes `initial`, `onSubmit`, `submitLabel` and `showStatus`, so the same form adds and edits.
  The detail page has **Edit** (`detail-edit`) and **Delete** (`detail-delete`, with confirmation).
- Changed or rejected: nothing.

## What I learned / what did not work

The first start failed with `SyntaxError: Illegal return statement` in `upload.js`: a few lines were lost when I
copied the file, so a `return` ended up outside its function. Then the server said it could not connect, because the
container was not started yet (`docker compose ps` was empty). After `docker compose up -d` I got
`Access denied for user 'carlog' (using password: NO)`: `backend/.env` was still the one from stage 9, without the
`DB_*` values. With the same password in both `.env` files the server printed `Connected to MariaDB`. In the browser
the page stayed white with `Importing binding name 'daysLeft' is not found`: I had replaced `utils/dates.js` with only
the new functions instead of adding them at the end, so the old ones were gone.