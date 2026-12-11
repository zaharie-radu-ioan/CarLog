# Stage 11: AI log

## Tools

- Claude (claude.ai)

## Conversations

- Claude

## Key requests

### 1. Adapting the stage 11 guide to CarLog

- Asked: how to add accounts to CarLog when cars, deadlines and documents all belong to a user.
- Got: `routes/auth.js` (register, login, me) with bcrypt and JWT, `middleware/auth.js` (`requireAuth`), the
  `JWT_SECRET` check in `server.js`, `/cars`, `/reminders` and `/documents` protected in `app.js`, and
  `DEMO_USER_ID` replaced by `req.user.id` in all three route files. The request fields stay `nume`, `email`,
  `parola` as the guide asks; the columns stay `name` and `password_hash`. Two demo users (Ana and Bogdan)
  with different cars and deadlines, so the separation of data can be seen.
- Changed or rejected: nothing.

### 2. Frontend

- Asked: how the React app keeps the user logged in and hides the pages from visitors.
- Got: `AuthContext.jsx`, `ProtectedRoute.jsx`, `LoginPage.jsx`, `RegisterPage.jsx` (reusing `Form.module.css`),
  the token sent automatically by `api.js` (also when opening a document), and the user name with a Log out
  button in the header, next to the theme switch.
- Changed or rejected: nothing.

### 3. Running it locally

- Asked: why `docker compose down -v` could not connect, and why the backend got "Access denied" for `carlog`.
- Got: Docker Desktop had to be started first, and an older MariaDB container (`mariadb-tw`) from another lab
  was holding port 3306, so the backend reached that one instead of `carlog-db`. Stopping it and resetting the
  volume fixed it. "Route not found" at login came from `app.js` without `app.use("/auth", authRouter)`.
- Changed or rejected: nothing.