# Backend: Image Editing Platform API

Node.js + Express + MongoDB (Mongoose). Base address: `http://localhost:8000/api/v1`

## What the backend does

| Feature | Where |
|---|---|
| Register (with privacy consent), login, logout, refresh token, change password | `src/controllers/auth.controller.js` |
| Separate admin login (role checked on the server) | `auth.controller.js` + `middlewares/auth.middleware.js` |
| Profile, delete my images, delete my account and all data | `src/controllers/user.controller.js` |
| Accessibility settings (font size, theme, text spacing, no animation) | `user.controller.js` + `models/userSettings.model.js` |
| Saved projects: save, list, search, rename, reopen, delete | `src/controllers/project.controller.js` |
| Edit history (each applied tool, in order) | `src/controllers/history.controller.js` |
| Presets (favourite adjustment values) | `src/controllers/preset.controller.js` |
| Usage statistics (tool counts, images processed) | `src/controllers/usage.controller.js` |
| Contact / feedback form | `src/controllers/feedback.controller.js` |
| Admin dashboard (users list, statistics, feedback) | `src/controllers/admin.controller.js` |

Image **processing** is done in the browser (React + Canvas). The backend only **stores** the image the user chooses to save.

## Setup (Windows PowerShell)

```powershell
cd backend
npm install
copy .env.example .env
```

Open `.env` and set:

- `MONGODB_URI`: local `mongodb://127.0.0.1:27017/imageedit` or your Atlas link
- `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`: two different long random strings. Generate one with:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `CORS_ORIGIN`: your React address (Vite default: `http://localhost:5173`)

Create the admin account (reads `ADMIN_*` from `.env`):

```powershell
npm run seed:admin
```

Start the server:

```powershell
npm run dev
```

Check: open `http://localhost:8000/api/v1/healthcheck` in the browser. You should see `"Server is running"`.

> After your first `npm install`, a `package-lock.json` file appears. **Commit it** (the manager does this once). It makes everyone use the same package versions.

## Tests

```powershell
npm test
```

| Test file | Needs MongoDB? | What it proves |
|---|---|---|
| `tests/validators.test.js` | No | Input checking functions are correct |
| `tests/imageStore.test.js` | No | Fake or wrong image files are rejected |
| `tests/api.test.js` | No | Login needed, bad input gives 400, injection blocked |
| `tests/api.integration.test.js` | **Yes** | Full flows: register, login, projects, history, presets, admin, delete account |

To run the database tests, set a **test** database (it gets wiped, never use your real one):

```powershell
$env:MONGODB_URI_TEST = "mongodb://127.0.0.1:27017/imageedit_test"
npm test
```

Without `MONGODB_URI_TEST`, the database tests are skipped (shown as "skipped", not "passed").

## Folder map

```
src/
  index.js            start server, connect DB, stop cleanly
  app.js              middleware order + all routes
  config/             env.js (reads .env), constants.js (tool names, limits)
  db/connect.js       MongoDB connection
  models/             database shapes (Mongoose schemas)
  routes/             URL -> controller mapping (+ which middleware protects it)
  controllers/        the actual logic for each URL
  middlewares/        verifyJWT, verifyAdmin, error handler
  utils/              ApiError, ApiResponse, asyncHandler, validators, tokens, imageStore
  scripts/seedAdmin.js
tests/                see table above
docs/API.md           every endpoint with example requests
uploads/              saved images (created automatically, ignored by Git)
```

## How to add a new API (the 5 steps)

1. **Model** (if new data): `src/models/xyz.model.js`
2. **Controller**: `src/controllers/xyz.controller.js`. Use `asyncHandler`, validate every input type, throw `ApiError`, reply `ApiResponse`.
3. **Route**: `src/routes/xyz.routes.js`. Add `router.use(verifyJWT)`. Admin only? add `verifyAdmin`.
4. **Register**: add `app.use("/api/v1/xyz", xyzRoutes)` in `src/app.js`.
5. **Test + docs**: add tests in `tests/`, and a section in `docs/API.md`.

## Security rules in this code (do not remove)

- Passwords are hashed with bcrypt. Never log or return them.
- `role` is never read from the request body.
- Every query on user data includes `owner: req.user._id`. Another user's item returns **404**.
- Inputs must be the right type (blocks `{"$gt": ""}` injection).
- Images are checked by their first bytes, limited to PNG/JPEG/WebP, max 10 MB.
- Login/register/feedback are rate limited.
- Tokens are in `httpOnly` cookies. A used refresh token cannot be used again.

## Known limits (honest list)

- Images are saved on the server's disk (`UPLOAD_DIR`). With many server copies you would need shared storage. For this project, one server is fine.
- Two browser tabs calling `/auth/refresh-token` at the same moment can log the user out once (token rotation). The frontend should refresh from one place only.
- Database tests were written to be run on a real MongoDB; run them before you submit.
