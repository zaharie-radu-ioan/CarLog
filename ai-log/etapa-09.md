# Stage 9: AI log

## Tools

- Claude (claude.ai)

## Conversations

- Claude

## Key requests

### 1. Adapting the backend to CarLog

- Asked: how to adapt the stage 9 guide (Express API instead of json-server) to CarLog.
- Got: a `backend/` folder with `app.js` separate from `server.js`, two routers, `routes/reminders.js` (all five operations) and `routes/cars.js` (list and read, because the form and the detail page need the cars), and `data.js` with the data from `db.json`, kept in memory. Errors always have the form `{ "error": "..." }`.
- Changed or rejected: nothing.

### 2. Server side validation

- Asked: what the server should check for a deadline.
- Got: `validation.js` with a whitelist of fields: the title is required with at most 100 characters, `type` must be one of the values from `constants.js`, `carId` must belong to an existing car, `expires` must be a real date (YYYY-MM-DD) between 2000 and ten years from now, `done` must be a boolean, and `notes` is optional. Anything else, such as an `id` sent by the client, is ignored. For PATCH only the fields that were sent are checked.
- Changed or rejected: nothing.

### 3. Connecting the frontend and removing json-server

- Asked: what changes in the frontend.
- Got: `request` in `api.js` now reads `body.error` from the response, so `/reminders/999` shows "Reminder not found" instead of "Server error: 404". `db.json`, the `api` script and the `json-server` package were removed.
- Changed or rejected: nothing.

## What I learned / what did not work

I tested every route with curl before opening the app: 200, 201, 400, 404 and 204 came back as expected. Opening `http://localhost:3001/` shows `Route not found`, because there is no route on `/`; that is the 404 handler working. The first POST I ran returned 400 because I pasted only the first line of the command, without the body, which is exactly the empty object case the validation must reject. The browser console showed no CORS errors, only the Vite messages.