<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Portfolio CMS Blueprint

Blueprint for building the database models and CRUD APIs for the 3 dynamic CMS modules rendered by this portfolio website: **Resume**, **Experience**, and **Projects**.

---

## 1. Resume Module

- **Frontend Usage:** `src/components/Hero.jsx` (`resumehandler` triggered by the **Download Resume** button).
- **Goal:** Store the active resume link (or version history with one active entry).

### Model Schema (`Resume`)

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `title` | `String` | No | `"Resume"` | Label/version name (e.g. `"Chandan Resume 2026"`). |
| `url` | `String` (URL) | Yes | — | Public resume URL (e.g. Google Drive or hosted PDF link). Validate `http://` or `https://`. |
| `isActive` | `Boolean` | No | `true` | Only one resume should be active at a time for the public site. |
| `createdAt` | `Date` | Auto | `now` | Timestamp. |
| `updatedAt` | `Date` | Auto | `now` | Timestamp. |

### CRUD API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/resume` | Public | Returns the currently active resume (`isActive: true`). |
| `GET` | `/api/resume/all` | Admin | Returns all resume entries (if keeping version history). |
| `POST` | `/api/resume` | Admin | Creates/sets a new resume (if `isActive: true`, deactivate previous ones). |
| `PUT` / `PATCH` | `/api/resume/:id` | Admin | Updates resume `title`, `url`, or `isActive`. |
| `DELETE` | `/api/resume/:id` | Admin | Deletes a resume entry. |

### Sample Payload (`POST` / `PATCH`)

```json
{
  "title": "Chandan Koranga Resume 2026",
  "url": "https://drive.google.com/file/d/18uy892z2Rlr_Dqg3o1yd7Hg7nt2IAgqz/view?usp=sharing",
  "isActive": true
}
```

---

## 2. Experience Module

- **Frontend Usage:** `src/components/Work.jsx` (`#experience` section).
- **Goal:** Manage work experience, internships, freelance projects, and open-source roles.

### Model Schema (`Experience`)

| Field | Type | Required | Default | Rendered As |
| --- | --- | --- | --- | --- |
| `role` | `String` | Yes | — | Card heading (`<h3>`) |
| `company` | `String` | Yes | — | Card subtitle (`<h4>`) & image `alt` |
| `duration` | `String` | Yes | — | Yellow badge (e.g. `"2 months"`, `"Freelance Project"`, `"NA"`) |
| `desc` | `String` | Yes | — | Card description paragraph |
| `tech` | `String[]` | Yes | `[]` | Tech stack pill tags |
| `image` | `String` (URL/path) | Yes | — | Top card image (`<Image>`) |
| `live` | `String` (URL) | No | `""` | **"View Project"** button `href` |
| `order` | `Number` | No | `0` | Controls display sort order (ascending) |
| `isVisible` | `Boolean` | No | `true` | Draft/hide toggle for CMS |
| `createdAt` | `Date` | Auto | `now` | Timestamp |
| `updatedAt` | `Date` | Auto | `now` | Timestamp |

### Validation Rules
- Require full URLs (`https://` or `http://`) for `live` when provided (note: existing hardcoded IISPPR entry had `"iisppr.org.in/"` without protocol).
- Trim strings inside `tech` and reject empty entries.
- Allow `image` to be an uploaded asset URL (Cloudinary/S3/etc.) or relative `/public` path during transition.

### CRUD API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/experiences` | Public | Lists visible experiences (`isVisible: true`), sorted by `order` asc, `createdAt` desc. |
| `GET` | `/api/experiences/admin` | Admin | Lists all experiences including hidden/draft ones. |
| `GET` | `/api/experiences/:id` | Public/Admin | Fetches a single experience by ID. |
| `POST` | `/api/experiences` | Admin | Creates a new experience entry. |
| `PUT` / `PATCH` | `/api/experiences/:id` | Admin | Updates an existing experience entry. |
| `DELETE` | `/api/experiences/:id` | Admin | Deletes an experience entry. |

### Sample Payload (`POST` / `PATCH`)

```json
{
  "role": "Full stack developer",
  "company": "Vower Energy",
  "duration": "2 months",
  "desc": "Designed and developed Authentication and foundation module, database models, 17 APIs and 33 pages at Vower Energy.",
  "tech": ["React", "Tailwind CSS", "PostgreSQL", "Express", "Prisma ORM"],
  "image": "https://res.cloudinary.com/.../vower.png",
  "live": "https://vower.in",
  "order": 1,
  "isVisible": true
}
```

---

## 3. Projects Module

- **Frontend Usage:** `src/components/Projects.jsx` (`#projects` section).
- **Goal:** Manage featured portfolio projects.

### Model Schema (`Project`)

| Field | Type | Required | Default | Rendered As |
| --- | --- | --- | --- | --- |
| `name` | `String` | Yes | — | Card heading (`<h3>`) & image `alt` |
| `desc` | `String` | Yes | — | Card description paragraph |
| `tech` | `String[]` | Yes | `[]` | Tech stack pill tags |
| `image` | `String` (URL/path) | Yes | — | Top card image (`<Image>`) |
| `github` | `String` (URL) | Yes | — | **"GitHub"** button `href` |
| `live` | `String` (URL) | No | `""` | **"Live Demo"** button `href` (hide/disable button when empty instead of using `"#"`) |
| `order` | `Number` | No | `0` | Controls display sort order (ascending) |
| `isVisible` | `Boolean` | No | `true` | Draft/hide toggle for CMS |
| `createdAt` | `Date` | Auto | `now` | Timestamp |
| `updatedAt` | `Date` | Auto | `now` | Timestamp |

### Validation Rules
- Require full URL (`https://` or `http://`) for `github`.
- Allow `live` to be empty/null; if provided, validate as full URL.
- Trim strings inside `tech` and reject empty entries.

### CRUD API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects` | Public | Lists visible projects (`isVisible: true`), sorted by `order` asc, `createdAt` desc. |
| `GET` | `/api/projects/admin` | Admin | Lists all projects including hidden/draft ones. |
| `GET` | `/api/projects/:id` | Public/Admin | Fetches a single project by ID. |
| `POST` | `/api/projects` | Admin | Creates a new project entry. |
| `PUT` / `PATCH` | `/api/projects/:id` | Admin | Updates an existing project entry. |
| `DELETE` | `/api/projects/:id` | Admin | Deletes a project entry. |

### Sample Payload (`POST` / `PATCH`)

```json
{
  "name": "Advanced URL Shortener",
  "desc": "Modern short link platform designed with analytics dashboard, QR code generation, password-protected URLs, custom aliases, expiry controls and fast secure redirection.",
  "tech": ["React", "Node.js", "Express", "MongoDB"],
  "image": "https://res.cloudinary.com/.../urlShortner.png",
  "github": "https://github.com/chandankoranga02/Advanced-URL-shortener",
  "live": "https://url.appnests.in",
  "order": 1,
  "isVisible": true
}
```

---

## Standard API Response Shape

Keep all CRUD responses consistent across the 3 modules:

```json
{
  "success": true,
  "message": "Projects fetched successfully",
  "data": []
}
```

Error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "error": "Field 'live' must be a valid URL"
}
```

---

## Recommended Frontend Integration Notes

1. **Next.js Image Domains:** If `image` URLs come from an external CDN (e.g. Cloudinary, S3, UploadThing), add the hostname to `images.remotePatterns` in `next.config.mjs`.
2. **Optional Links:**
   - In `Projects.jsx`, conditionally render or disable the **Live Demo** button when `project.live` is empty instead of linking to `"#"`.
   - In `Work.jsx`, conditionally render or disable the **View Project** button when `job.live` is empty.
3. **CORS:** Allow the portfolio frontend domain and CMS admin domain in the backend CORS config.
4. **Auth:** Protect all `POST`, `PUT`/`PATCH`, `DELETE`, and `/admin` `GET` routes with admin authentication (e.g. JWT / session cookie). Keep public `GET` routes unauthenticated.
5. **Reordering (Optional):** Add `PATCH /api/experiences/reorder` and `PATCH /api/projects/reorder` later to bulk-update `order` values from the CMS UI.

