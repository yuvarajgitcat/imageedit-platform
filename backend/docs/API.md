# API Reference (v1)

Base: `http://localhost:8000/api/v1`
Every reply has this shape:

```json
{ "statusCode": 200, "data": { }, "message": "Success", "success": true }
```
Errors: `{ "statusCode": 400, "success": false, "message": "...", "errors": [], "data": null }`

**Login:** after `/auth/login` the server sets two `httpOnly` cookies (`accessToken`, `refreshToken`). In React use `fetch(url, { credentials: "include" })`.
In Postman you may instead send the header `Authorization: Bearer <accessToken>`.

Common status codes: `200` ok, `201` created, `400` bad input, `401` not logged in / wrong login, `403` not allowed, `404` not found (also for other people's items), `409` already exists, `413` too big, `415` wrong image type, `429` too many requests.

## Auth

| Method | URL | Login? | Body |
|---|---|---|---|
| POST | `/auth/register` | no | `{ fullName, username, email, password, consent: true }` |
| POST | `/auth/login` | no | `{ identifier, password }` (identifier = email or username) |
| POST | `/auth/admin/login` | no | same as login, admin accounts only |
| POST | `/auth/refresh-token` | cookie | none (or `{ refreshToken }`) |
| POST | `/auth/logout` | yes | none |
| POST | `/auth/change-password` | yes | `{ oldPassword, newPassword }` |

Rules: username 3-20 chars (`a-z 0-9 _`), password 8-64 chars with a letter and a number, `consent` must be exactly `true`.
Normal users and admins cannot use each other's login URL.

## Me (account, privacy, settings)

| Method | URL | Body |
|---|---|---|
| GET | `/users/me` | |
| PATCH | `/users/me` | `{ fullName?, email? }` |
| DELETE | `/users/me` | `{ password }` deletes account and ALL saved data |
| DELETE | `/users/me/images` | `{ password }` deletes all saved images/projects only |
| GET | `/users/me/consent` | shows when/which privacy notice version was accepted |
| GET | `/users/me/settings` | |
| PATCH | `/users/me/settings` | any of `{ fontSize: 12-32, theme: "light"/"dark"/"high-contrast"/"colour-blind", textSpacing: "normal"/"relaxed"/"wide", reducedMotion: bool, keyboardNavigation: bool }` |

## Projects

| Method | URL | Notes |
|---|---|---|
| POST | `/projects` | `{ name, image: "data:image/png;base64,...", width?, height?, editState? }` max 50 projects, image max 10 MB (PNG/JPEG/WebP) |
| GET | `/projects?page=1&limit=10&q=text` | newest first |
| GET | `/projects/:id` | details + `editState` + `imageUrl` |
| GET | `/projects/:id/image` | the image file (needs login; use fetch with credentials and `blob()`) |
| PATCH | `/projects/:id` | `{ name?, editState?, image?, width?, height? }` at least one |
| DELETE | `/projects/:id` | deletes image file and history too |

In React, get the data URL with `canvas.toDataURL("image/png")`.

## Edit history

| Method | URL | Body |
|---|---|---|
| POST | `/projects/:id/history` | `{ tool, params? }` tool must be from the list below |
| GET | `/projects/:id/history?page=1&limit=20` | oldest first (`seq` 1, 2, 3...) |
| DELETE | `/projects/:id/history` | reset |

Only the latest 200 steps are kept. Undo/redo itself happens in the browser.

Allowed `tool` names: `brightness, contrast, levels, exposure, highlights, shadows, blacks, whites, saturation, hue, temperature, histogram, histogram-equalization, grayscale, sepia, invert, threshold, blur, sharpen, noise-reduction, edge-detection, emboss, pixelate, vignette, resize, crop, rotate, flip, grabcut, livewire, background-replace, format-convert`
(Edit `src/config/constants.js` to add more.)

## Presets

| Method | URL | Body |
|---|---|---|
| GET | `/presets` | |
| POST | `/presets` | `{ name, values: { brightness: 10, contrast: 5 } }` same name twice gives 409 |
| PATCH | `/presets/:id` | `{ name?, values? }` |
| DELETE | `/presets/:id` | |

## Usage statistics (for the admin dashboard)

| Method | URL | Body |
|---|---|---|
| POST | `/usage` | `{ tool }` call once each time a tool is applied |
| POST | `/usage/image-processed` | `{ count? }` call once per exported image |

## Feedback (contact form)

| Method | URL | Body |
|---|---|---|
| POST | `/feedback` | `{ name, email, message }` public, 10 per 15 minutes |

## Admin (admin login required, otherwise 403)

| Method | URL |
|---|---|
| GET | `/admin/users?page=1&limit=10&q=text` |
| GET | `/admin/stats` returns `totalUsers, newUsersLast7Days, totalSavedProjects, imagesProcessed, feedbackMessages, mostUsedTools[]` |
| GET | `/admin/feedback?page=1&limit=10` |

## Health

`GET /healthcheck` returns `{ status: "ok", uptime }`.
