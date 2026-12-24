# Personal Console API Reference & Frontend Integration Guide

Complete reference for all **12 Personal Console APIs** + **Overview Dashboard** endpoint, written so a frontend developer or AI agent can implement every screen accurately.

---

## Base URL & Health Check

- **Local Base URL:** `http://localhost:5000`
- **Console Base Prefix:** `http://localhost:5000/api/console`
- **Health Check:** `GET /health` → `{ "success": true, "message": "healthy" }`

---

## Authentication & Role Rules (`console` ONLY)

Every single `/api/console/*` endpoint is protected by **`verifyToken` + `requireRole("console")`**.

- You **must** log in with **`role: "console"`**.
- A **`cms`** JWT token is rejected with **`403 Forbidden`** on all console routes.
- A missing, invalid, or expired token is rejected with **`401 Unauthorized`**.

### Auth Endpoints (`/api/v1/auth`)

| Method | Endpoint | Body | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/signup` | `{ email, password, role: "console" }` | Create console account (`/singup` alias supported). Min 6-char password. |
| `POST` | `/api/v1/auth/login` | `{ email, password, role: "console" }` | Returns `{ success, message, user: { id, email, role }, token }` and sets HTTP-only cookie `Token`. |
| `POST` | `/api/v1/auth/logout` | — | Clears `Token` cookie. |

*(OTP / password-reset routes are currently disabled.)*

### Sending the Token
Use any of:
- `Authorization: Bearer <token>` *(recommended)*
- `x-access-token: <token>`
- Cookie: `Token=<token>` *(with `credentials: "include"`)*

### Standard Response Shapes

**Success**
```json
{
  "success": true,
  "message": "Contacts fetched successfully",
  "data": []
}
```

**Error (`400` / `401` / `403` / `404` / `409` / `500`)**
```json
{
  "success": false,
  "message": "Validation failed",
  "error": "Field 'url' must be a valid http:// or https:// URL"
}
```

---

## 0. Console Overview (`/api/console/overview`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/overview` | `console` | Returns document counts for all console sections. |

**Response (`200`)**
```json
{
  "success": true,
  "message": "Console overview fetched successfully",
  "data": {
    "contacts": 12,
    "photos": 24,
    "videos": 3,
    "documents": 8,
    "emails": 15,
    "notes": 9,
    "links": 18,
    "passwords": 6,
    "scheduledNotifications": 2,
    "apiKeys": 7,
    "bucketList": { "total": 10, "completed": 4 },
    "tasks": { "pending": 5, "completed": 11 }
  }
}
```

---

## 1. Contacts (`/api/console/contacts`)

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/contacts` | `?search=` (matches `name`, `phoneNumber`, `email`) | List contacts sorted by `name` asc |
| `GET` | `/api/console/contacts/:id` | — | Get single contact |
| `POST` | `/api/console/contacts` | JSON: `{ name*, phoneNumber*, email? }` | Create contact |
| `PUT` / `PATCH` | `/api/console/contacts/:id` | JSON: `{ name?, phoneNumber?, email? }` | Update contact |
| `DELETE` | `/api/console/contacts/:id` | — | Delete contact |

**Sample Item**
```json
{
  "_id": "676b...",
  "name": "Rahul Sharma",
  "phoneNumber": "+919876543210",
  "email": "rahul@example.com",
  "createdAt": "2026-12-24T17:00:00.000Z",
  "updatedAt": "2026-12-24T17:00:00.000Z"
}
```

---

## 2. Photo Storage (`/api/console/photos`) — Cloudinary (`image`)

- **Upload content-type:** `multipart/form-data`
- **File field name:** `image` *(JPEG, JPG, PNG, WebP — max `5 MB`)*
- Deletes asset from **Cloudinary** + MongoDB on `DELETE`.

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/photos` | `?tag=&search=&folder=` | List photos (newest first) |
| `GET` | `/api/console/photos/:id` | — | Get single photo |
| `POST` | `/api/console/photos` | `FormData`: `image*`, `title?`, `description?`, `tags?`, `folder?` | Upload photo to Cloudinary & save metadata |
| `PUT` / `PATCH` | `/api/console/photos/:id` | `FormData` or JSON: `image?`, `title?`, `description?`, `tags?` | Update metadata or replace photo |
| `DELETE` | `/api/console/photos/:id` | — | Delete from Cloudinary + MongoDB |

> **Tags format in `FormData`:** send JSON array string `'["travel","2026"]'` or comma-separated `"travel, 2026"`.

**Sample Item**
```json
{
  "_id": "676b...",
  "title": "Trip Photo",
  "description": "Mountains",
  "url": "https://res.cloudinary.com/<cloud>/image/upload/.../photo.png",
  "publicId": "console/photos/abc123",
  "format": "png",
  "width": 1920,
  "height": 1080,
  "size": 245120,
  "resourceType": "image",
  "folder": "console/photos",
  "tags": ["travel", "2026"],
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

## 3. Videos (`/api/console/videos`) — Cloudinary (`video`)

- **Upload content-type:** `multipart/form-data`
- **File field name:** `video` *(any `video/*` mimetype — max **`100 MB`**)*
- Deletes asset from **Cloudinary** (`resource_type: "video"`) + MongoDB on `DELETE`.

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/videos` | `?tag=&search=` | List videos (newest first) |
| `GET` | `/api/console/videos/:id` | — | Get single video |
| `POST` | `/api/console/videos` | `FormData`: `video*`, `title?`, `description?`, `tags?`, `folder?` | Upload video to Cloudinary & save metadata |
| `PUT` / `PATCH` | `/api/console/videos/:id` | JSON: `{ title?, description?, tags? }` | Update video metadata |
| `DELETE` | `/api/console/videos/:id` | — | Delete from Cloudinary + MongoDB |

**Sample Item**
```json
{
  "_id": "676b...",
  "title": "Demo Recording",
  "description": "Portfolio walkthrough",
  "url": "https://res.cloudinary.com/<cloud>/video/upload/.../demo.mp4",
  "publicId": "console/videos/xyz789",
  "format": "mp4",
  "duration": 42.5,
  "width": 1280,
  "height": 720,
  "size": 12451200,
  "thumbnailUrl": "",
  "resourceType": "video",
  "folder": "console/videos",
  "tags": ["demo"],
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

## 4. Documents (`/api/console/documents`) — Cloudinary (`raw`, any file type)

- **Upload content-type:** `multipart/form-data`
- **File field name:** `file` *(accepts **any** file type — max `50 MB`)*
- Deletes asset from **Cloudinary** (`resource_type: "raw"`) + MongoDB on `DELETE`.

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/documents` | `?category=&tag=&search=` | List documents (newest first) |
| `GET` | `/api/console/documents/:id` | — | Get single document |
| `POST` | `/api/console/documents` | `FormData`: `file*`, `name?`, `description?`, `category?`, `tags?` | Upload any file to Cloudinary & save metadata (`name` defaults to original filename) |
| `PUT` / `PATCH` | `/api/console/documents/:id` | `FormData` or JSON: `file?`, `name?`, `description?`, `category?`, `tags?` | Update metadata or replace file |
| `DELETE` | `/api/console/documents/:id` | — | Delete from Cloudinary + MongoDB |

---

## 5. Emails (`/api/console/emails`) — Resend + Cloudinary Attachments

- **Default sender:** `EMAIL_FROM` in `.env` (currently `@appnests.in` / fallback `"Console <noreply@appnests.in>"`).
- **Attachments field name:** `attachments` *(multiple files, max 5 files, 50MB each, any datatype)*

| Method | Endpoint | Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/emails` | `?status=draft\|sent\|failed&search=` | List emails (newest first) |
| `GET` | `/api/console/emails/:id` | — | Get single email |
| `POST` | `/api/console/emails/draft` | JSON or `FormData`: `toEmail*`, `subject*`, `body*`, `fromEmail?`, `attachments[]?` | Save email as draft |
| `POST` | `/api/console/emails/send` | JSON or `FormData`: `toEmail*`, `subject*`, `body*`, `fromEmail?`, `attachments[]?` | Send immediately via Resend & save record |
| `PUT` / `PATCH` | `/api/console/emails/:id` | JSON or `FormData`: `fromEmail?`, `toEmail?`, `subject?`, `body?`, `attachments[]?` | Edit draft |
| `POST` | `/api/console/emails/:id/send` | — | Send an existing saved draft via Resend |
| `DELETE` | `/api/console/emails/:id` | — | Delete email record (+ Cloudinary attachments) |

**Sample Item**
```json
{
  "_id": "676b...",
  "fromEmail": "no-reply@appnests.in",
  "toEmail": "someone@example.com",
  "subject": "Project Update",
  "body": "<p>Hello!</p>",
  "attachments": [
    {
      "name": "report.pdf",
      "url": "https://res.cloudinary.com/.../report.pdf",
      "publicId": "console/email-attachments/...",
      "mimeType": "application/pdf",
      "size": 102400
    }
  ],
  "sentDate": "2026-12-24T17:20:00.000Z",
  "isDraft": false,
  "status": "sent",
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

## 6. Notes (`/api/console/notes`)

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/notes` | `?tag=&search=` | List notes (sorted by `updatedAt` desc) |
| `GET` | `/api/console/notes/:id` | — | Get single note |
| `POST` | `/api/console/notes` | JSON: `{ title*, body*, tags?, color? }` | Create note |
| `PUT` / `PATCH` | `/api/console/notes/:id` | JSON: `{ title?, body?, tags?, color? }` | Update note |
| `DELETE` | `/api/console/notes/:id` | — | Delete note |

---

## 7. Links (`/api/console/links`)

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/links` | `?category=&search=` | List links (newest first) |
| `GET` | `/api/console/links/:id` | — | Get single link |
| `POST` | `/api/console/links` | JSON: `{ name*, url*, description?, category? }` | Create link (`url` must start with `http://` or `https://`) |
| `PUT` / `PATCH` | `/api/console/links/:id` | JSON: `{ name?, url?, description?, category? }` | Update link |
| `DELETE` | `/api/console/links/:id` | — | Delete link |

---

## 8. Passwords (`/api/console/passwords`) — Plain Text (No Encryption)

- `value` is **hidden by default** in `GET` responses (`select: false` in Mongoose).
- Pass **`?reveal=true`** on `GET /` or `GET /:id` to include `value`.

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/passwords` | `?tag=&search=&reveal=true` | List password entries (`value` omitted unless `reveal=true`) |
| `GET` | `/api/console/passwords/:id` | `?reveal=true` | Get single password entry |
| `POST` | `/api/console/passwords` | JSON: `{ key*, value*, tags? }` | Create entry |
| `PUT` / `PATCH` | `/api/console/passwords/:id` | JSON: `{ key?, value?, tags? }` | Update entry |
| `DELETE` | `/api/console/passwords/:id` | — | Delete entry |

---

## 9. Email Notifications (`/api/console/email-notifications`)

- **Default `toEmail`:** `"chandan.koranga.2025@gmail.com"` (if omitted).
- **Default `fromEmail`:** `EMAIL_FROM` in `.env` (fallback `"Console <noreply@appnests.in>"`).
- **Status enum:** `"scheduled" | "processing" | "sent" | "failed" | "cancelled"`.
- *(Note: BullMQ + Redis delayed-job worker is not wired yet; records are persisted cleanly in MongoDB ready for scheduling.)*

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/email-notifications` | `?status=` | List notifications (sorted by `scheduledTime` asc) |
| `GET` | `/api/console/email-notifications/:id` | — | Get single notification |
| `POST` | `/api/console/email-notifications` | JSON: `{ subject*, bodyText*, scheduledTime*, fromEmail?, toEmail? }` | Schedule notification |
| `PUT` / `PATCH` | `/api/console/email-notifications/:id` | JSON: `{ subject?, bodyText?, scheduledTime?, fromEmail?, toEmail? }` | Update notification |
| `POST` | `/api/console/email-notifications/:id/cancel` | — | Sets `status: "cancelled"` |
| `DELETE` | `/api/console/email-notifications/:id` | — | Delete notification |

---

## 10. API Keys (`/api/console/api-keys`) — Plain Text (No Encryption)

- `value` is **hidden by default** in `GET` responses. Pass **`?reveal=true`** to include it.
- Use `group` (e.g. `"Cloudinary"`) to group multiple keys under one provider.

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/api-keys` | `?group=&tag=&search=&reveal=true` | List API keys (`value` omitted unless `reveal=true`) |
| `GET` | `/api/console/api-keys/groups` | — | List groups with item counts: `[{ group: "Cloudinary", count: 3 }]` |
| `GET` | `/api/console/api-keys/:id` | `?reveal=true` | Get single API key |
| `POST` | `/api/console/api-keys` | JSON: `{ name*, key*, value*, group?, tags?, description? }` | Create API key |
| `PUT` / `PATCH` | `/api/console/api-keys/:id` | JSON: `{ name?, key?, value?, group?, tags?, description? }` | Update API key |
| `DELETE` | `/api/console/api-keys/:id` | — | Delete API key |

---

## 11. Bucket List (`/api/console/bucket-list`)

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/bucket-list` | `?category=&group=&completed=true\|false` | List items sorted by `rank` asc |
| `GET` | `/api/console/bucket-list/categories` | — | Distinct categories array: `["Travel", "Career"]` |
| `GET` | `/api/console/bucket-list/:id` | — | Get single item |
| `POST` | `/api/console/bucket-list` | JSON: `{ category*, name*, rank?, group?, description?, isCompleted? }` | Create item |
| `PUT` / `PATCH` | `/api/console/bucket-list/:id` | JSON: `{ category?, name?, rank?, group?, description?, isCompleted? }` | Update item |
| `PATCH` | `/api/console/bucket-list/:id/toggle` | — | Toggles `isCompleted` and auto-sets/clears `completedAt` |
| `DELETE` | `/api/console/bucket-list/:id` | — | Delete item |

---

## 12. Tasks (`/api/console/tasks`)

- **Status enum:** `"pending" | "completed"` (default `"pending"`).
- `deadline` is optional (`Date` ISO string or `null`).

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/console/tasks` | `?status=pending\|completed&tag=&search=` | List tasks sorted by `deadline` asc, `createdAt` desc |
| `GET` | `/api/console/tasks/:id` | — | Get single task |
| `POST` | `/api/console/tasks` | JSON: `{ name*, description?, deadline?, status?, tags? }` | Create task |
| `PUT` / `PATCH` | `/api/console/tasks/:id` | JSON: `{ name?, description?, deadline?, status?, tags? }` | Update task |
| `PATCH` | `/api/console/tasks/:id/status` | JSON: `{ status?: "pending" \| "completed" }` *(omit body to toggle)* | Update or toggle status |
| `DELETE` | `/api/console/tasks/:id` | — | Delete task |

---

## Frontend Helper Snippet (Reusable API Client)

```js
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// 1. Login as Console Admin
export async function loginConsole(email, password) {
  const res = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password, role: "console" }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Login failed");
  return json; // { success, message, user: { id, email, role }, token }
}

// 2. Generic JSON request helper
export async function consoleFetch(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${API_URL}/api/console${path}`, {
    method,
    credentials: "include",
    headers: {
      ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || json.message || "Request failed");
  return json.data;
}

// Examples:
// const overview = await consoleFetch("/overview", { token });
// const contacts = await consoleFetch("/contacts?search=rahul", { token });
// const revealed = await consoleFetch("/passwords?reveal=true", { token });
// await consoleFetch("/bucket-list/ID/toggle", { method: "PATCH", token });
//
// Uploading a photo:
// const fd = new FormData();
// fd.append("title", "Sunset");
// fd.append("image", photoFile); // MUST be "image" for photos, "video" for videos, "file" for documents
// await consoleFetch("/photos", { method: "POST", body: fd, token });
```
