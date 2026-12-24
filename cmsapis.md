# Portfolio CMS API Documentation & Frontend Integration Guide

Complete reference for the **Resume**, **Experience**, and **Projects** CMS APIs, with Cloudinary file upload support and frontend integration examples.

---

## Base URL & Health Check

- **Local Base URL:** `http://localhost:5000`
- **Health Check:** `GET /health` → `{ "success": true, "message": "healthy" }`

---

## Authentication (Role-Based: `cms` vs `console`)

All **CMS admin** endpoints (`POST`, `PUT`, `PATCH`, `DELETE`, and `/all` or `/admin` `GET` routes) are protected by `verifyToken` + `requireRole("cms")`.

- Only a JWT signed for the **`cms`** role can manage **Resume**, **Experience**, and **Projects**.
- A **`console`** role token will be rejected with `403 Forbidden` on CMS routes.
- **Public** `GET` endpoints (`GET /api/resume`, `GET /api/experiences`, `GET /api/experiences/:id`, `GET /api/projects`, `GET /api/projects/:id`) require no auth.

### Auth Endpoints (`/api/v1/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/signup` | Public | Creates a `cms` or `console` account (`/singup` alias also supported). |
| `POST` | `/api/v1/auth/login` | Public | Logs in with `email` + `password` + `role`. Any mismatch returns `401`. |
| `POST` | `/api/v1/auth/logout` | Public | Clears the `Token` cookie. |

*(OTP / reset-password routes are currently disabled.)*

### Signup Request Body (`POST /api/v1/auth/signup`)
```json
{
  "email": "cms@yourdomain.com",
  "password": "StrongPassword123!",
  "role": "cms"
}
```
- `role` must be `"cms"` or `"console"`.
- `password` must be at least 6 characters.

### Login Request Body (`POST /api/v1/auth/login`)
```json
{
  "email": "cms@yourdomain.com",
  "password": "StrongPassword123!",
  "role": "cms"
}
```

### Login Success Response (`200`)
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "6765...",
    "email": "cms@yourdomain.com",
    "role": "cms"
  },
  "token": "<jwt_token>"
}
```
*(Also sets an HTTP-only `Token` cookie automatically.)*

### Sending the Token
Pass the JWT token using any of the following:
- `Authorization: Bearer <token>` *(recommended)*
- `x-access-token: <token>`
- Cookie: `Token=<token>` *(with `credentials: "include"`)*

### Auth Error Responses
- **`401 Unauthorized`** (missing/invalid/expired token, or wrong email/password/role combo):
  ```json
  {
    "success": false,
    "message": "Access denied. No token provided."
  }
  ```
- **`403 Forbidden`** (valid token, wrong role — e.g. `console` token calling a `cms` route):
  ```json
  {
    "success": false,
    "message": "Access denied. Insufficient role permissions."
  }
  ```

---

## Standard Response Format

### Success
```json
{
  "success": true,
  "message": "Projects fetched successfully",
  "data": []
}
```

### Error
```json
{
  "success": false,
  "message": "Validation failed",
  "error": "Field 'live' must be a valid http:// or https:// URL"
}
```

---

## File Uploads (Multer + Cloudinary)

Uploaded files are held in memory by Multer, streamed directly to **Cloudinary**, and only the resulting `secure_url` is saved in MongoDB.

| Module | Field Name | Allowed Types | Max Size | Cloudinary Folder | Fallback (No File) |
| --- | --- | --- | --- | --- | --- |
| **Resume** | `file` | `application/pdf` | `10 MB` | `portfolio/resume` | Send `url` string (`http://` or `https://`) |
| **Experience** | `image` | `jpeg`, `jpg`, `png`, `webp` | `5 MB` | `portfolio/experiences` | Send `image` URL or relative `/path` |
| **Projects** | `image` | `jpeg`, `jpg`, `png`, `webp` | `5 MB` | `portfolio/projects` | Send `image` URL or relative `/path` |

---

## 1. Resume API (`/api/resume`)

### Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/resume` | Public | Returns the currently active resume (`isActive: true`). Returns `404` if none is active. |
| `GET` | `/api/resume/all` | Admin | Returns all resume versions (active first, then newest). |
| `POST` | `/api/resume` | Admin | Creates a new resume. If `isActive` is `true`, all previous resumes are automatically deactivated. |
| `PUT` / `PATCH` | `/api/resume/:id` | Admin | Updates `title`, `url` (or replaces PDF via `file`), or `isActive`. Setting `isActive: true` deactivates other resumes. |
| `DELETE` | `/api/resume/:id` | Admin | Deletes a resume entry by MongoDB `_id`. |

### Fields

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `title` | `String` | No | `"Resume"` | Version label (e.g. `"Chandan Resume 2026"`). |
| `file` | PDF File | Yes* | — | Upload field name for PDF (`multipart/form-data`). |
| `url` | `String` | Yes* | — | Required if `file` is not uploaded. Must start with `http://` or `https://`. |
| `isActive` | `Boolean` | No | `true` | Only one resume is active at a time. Accepts `"true"`/`"false"` in form-data. |

### Sample Response (`GET /api/resume`)
```json
{
  "success": true,
  "message": "Active resume fetched successfully",
  "data": {
    "_id": "6765...",
    "title": "Chandan Koranga Resume 2026",
    "url": "https://res.cloudinary.com/<cloud>/image/upload/v.../portfolio/resume/resume.pdf",
    "isActive": true,
    "createdAt": "2026-12-19T17:27:00.000Z",
    "updatedAt": "2026-12-19T17:27:00.000Z"
  }
}
```

---

## 2. Experience API (`/api/experiences`)

### Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/experiences` | Public | Lists visible experiences (`isVisible: true`), sorted by `order` asc, `createdAt` desc. |
| `GET` | `/api/experiences/admin` | Admin | Lists all experiences including hidden/draft ones. |
| `GET` | `/api/experiences/:id` | Public | Fetches a single experience by MongoDB `_id`. |
| `POST` | `/api/experiences` | Admin | Creates a new experience (`multipart/form-data` with `image` file, or JSON with `image` URL/path). |
| `PUT` / `PATCH` | `/api/experiences/:id` | Admin | Updates any field or replaces the image. |
| `DELETE` | `/api/experiences/:id` | Admin | Deletes an experience by MongoDB `_id`. |

### Fields

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `role` | `String` | Yes | — | Job title / role. |
| `company` | `String` | Yes | — | Company or organization name. |
| `duration` | `String` | Yes | — | e.g. `"2 months"`, `"Freelance Project"`. |
| `desc` | `String` | Yes | — | Card description. |
| `tech` | `String[]` | Yes | `[]` | In `FormData`, send as JSON string (`'["React","Node.js"]'`) or comma-separated (`"React, Node.js"`). Empty entries are rejected. |
| `image` | File or `String` | Yes | — | Image file (`jpeg`/`jpg`/`png`/`webp`, max 5MB) or valid URL/relative `/` path. |
| `live` | `String` | No | `""` | Optional full `http://` or `https://` URL. |
| `order` | `Number` | No | `0` | Ascending display sort order. |
| `isVisible` | `Boolean` | No | `true` | Draft/hide toggle for CMS. |

---

## 3. Projects API (`/api/projects`)

### Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects` | Public | Lists visible projects (`isVisible: true`), sorted by `order` asc, `createdAt` desc. |
| `GET` | `/api/projects/admin` | Admin | Lists all projects including hidden/draft ones. |
| `GET` | `/api/projects/:id` | Public | Fetches a single project by MongoDB `_id`. |
| `POST` | `/api/projects` | Admin | Creates a new project (`multipart/form-data` with `image` file, or JSON with `image` URL/path). |
| `PUT` / `PATCH` | `/api/projects/:id` | Admin | Updates any field or replaces the image. |
| `DELETE` | `/api/projects/:id` | Admin | Deletes a project by MongoDB `_id`. |

### Fields

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `name` | `String` | Yes | — | Project title. |
| `desc` | `String` | Yes | — | Card description. |
| `tech` | `String[]` | Yes | `[]` | In `FormData`, send as JSON string (`'["React","MongoDB"]'`) or comma-separated (`"React, MongoDB"`). Empty entries are rejected. |
| `image` | File or `String` | Yes | — | Image file (`jpeg`/`jpg`/`png`/`webp`, max 5MB) or valid URL/relative `/` path. |
| `github` | `String` | Yes | — | Full `http://` or `https://` URL. |
| `live` | `String` | No | `""` | Optional full `http://` or `https://` URL. |
| `order` | `Number` | No | `0` | Ascending display sort order. |
| `isVisible` | `Boolean` | No | `true` | Draft/hide toggle for CMS. |

---

## Frontend Implementation Guide

Set an environment variable in your frontend (e.g. `.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 0. Admin Login (Get CMS JWT Token)

```js
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function loginCms(email, password) {
  const res = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      email,
      password,
      role: "cms", // MUST be "cms" for Resume, Experience, and Projects
    }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Login failed");
  return json; // { success, message, user: { id, email, role }, token }
}

export async function logout() {
  const res = await fetch(`${API_URL}/api/v1/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  return res.json();
}
```

### 1. Public Portfolio Fetch (No Auth)

```js
// Resume (Hero.jsx — Download Resume button)
export async function fetchActiveResume() {
  const res = await fetch(`${API_URL}/api/resume`);
  if (!res.ok) return null;
  const json = await res.json();
  return json.data; // { title, url, isActive, ... }
}

// Experiences (Work.jsx — #experience section)
export async function fetchExperiences() {
  const res = await fetch(`${API_URL}/api/experiences`);
  const json = await res.json();
  return json.data || [];
}

// Projects (Projects.jsx — #projects section)
export async function fetchProjects() {
  const res = await fetch(`${API_URL}/api/projects`);
  const json = await res.json();
  return json.data || [];
}
```

### 2. Admin CMS — Upload Resume PDF (`POST /api/resume`)

> **Important:** Do **not** manually set `Content-Type` when sending `FormData`; the browser automatically sets the multipart boundary.

```js
export async function uploadResume({ title, pdfFile, isActive = true }, token) {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("isActive", String(isActive));
  formData.append("file", pdfFile); // field name MUST be "file"

  const res = await fetch(`${API_URL}/api/resume`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || json.message);
  return json.data;
}
```

### 3. Admin CMS — Create Experience with Image (`POST /api/experiences`)

```js
export async function createExperience(payload, imageFile, token) {
  const formData = new FormData();
  formData.append("role", payload.role);
  formData.append("company", payload.company);
  formData.append("duration", payload.duration);
  formData.append("desc", payload.desc);
  formData.append("tech", JSON.stringify(payload.tech)); // e.g. ["React", "Express"]
  formData.append("live", payload.live || "");
  formData.append("order", String(payload.order ?? 0));
  formData.append("isVisible", String(payload.isVisible ?? true));
  formData.append("image", imageFile); // field name MUST be "image"

  const res = await fetch(`${API_URL}/api/experiences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || json.message);
  return json.data;
}
```

### 4. Admin CMS — Create Project with Image (`POST /api/projects`)

```js
export async function createProject(payload, imageFile, token) {
  const formData = new FormData();
  formData.append("name", payload.name);
  formData.append("desc", payload.desc);
  formData.append("tech", JSON.stringify(payload.tech)); // e.g. ["React", "MongoDB"]
  formData.append("github", payload.github);
  formData.append("live", payload.live || "");
  formData.append("order", String(payload.order ?? 0));
  formData.append("isVisible", String(payload.isVisible ?? true));
  formData.append("image", imageFile); // field name MUST be "image"

  const res = await fetch(`${API_URL}/api/projects`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || json.message);
  return json.data;
}
```

### 5. Admin CMS — Update (JSON Only, No New File)

```js
// Toggle visibility or update text fields without re-uploading the image
export async function updateProject(id, updates, token) {
  const res = await fetch(`${API_URL}/api/projects/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates), // e.g. { isVisible: false, order: 2 }
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || json.message);
  return json.data;
}
```

### 6. Admin CMS — Delete

```js
export async function deleteItem(resource, id, token) {
  // resource: "resume" | "experiences" | "projects"
  const res = await fetch(`${API_URL}/api/${resource}/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || json.message);
  return json.data;
}
```

### 7. Frontend Tips

- **Next.js Images:** Add Cloudinary to `images.remotePatterns` in `next.config.mjs`:
  ```js
  export default {
    images: {
      remotePatterns: [
        {
          protocol: "https",
          hostname: "res.cloudinary.com",
        },
      ],
    },
  };
  ```
- **Optional Links:** Hide or disable the **Live Demo** button (`Projects.jsx`) and **View Project** button (`Work.jsx`) when `live` is empty (`""`).
- **Resume Button:** Use `window.open(resume.url, "_blank", "noopener,noreferrer")` when `resume?.url` is loaded.
