import { API_BASE, getAuthHeaders } from "@/lib/auth/authClient";

export { API_BASE };

export const isApiConfigured = Boolean(process.env.NEXT_PUBLIC_API_URL);

function normalizeId(item) {
  if (!item) return item;
  if (item.id) return item;
  if (item._id) return { ...item, id: item._id };
  return item;
}

async function request(path, options = {}, requiresAuth = false) {
  const isFormData = options.body instanceof FormData;
  const authHeaders = requiresAuth ? getAuthHeaders("cms") : {};
  const headers = { ...authHeaders, ...(options.headers || {}) };

  // Never set Content-Type manually for FormData so the browser sets the multipart boundary.
  if (!isFormData && options.body !== undefined && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(
      payload?.error || payload?.message || `Request failed (${res.status})`
    );
    err.status = res.status;
    throw err;
  }
  return payload?.data ?? payload;
}

function buildProjectFormData(body, imageFile) {
  const formData = new FormData();
  if (body.name !== undefined) formData.append("name", body.name);
  if (body.desc !== undefined) formData.append("desc", body.desc);
  if (body.tech !== undefined) {
    formData.append("tech", JSON.stringify(Array.isArray(body.tech) ? body.tech : []));
  }
  if (body.github !== undefined) formData.append("github", body.github);
  if (body.live !== undefined) formData.append("live", body.live || "");
  if (body.order !== undefined) formData.append("order", String(body.order ?? 0));
  if (body.isVisible !== undefined) formData.append("isVisible", String(body.isVisible ?? true));
  if (imageFile) {
    formData.append("image", imageFile);
  } else if (body.image !== undefined) {
    formData.append("image", body.image);
  }
  return formData;
}

function buildExperienceFormData(body, imageFile) {
  const formData = new FormData();
  if (body.role !== undefined) formData.append("role", body.role);
  if (body.company !== undefined) formData.append("company", body.company);
  if (body.duration !== undefined) formData.append("duration", body.duration);
  if (body.desc !== undefined) formData.append("desc", body.desc);
  if (body.tech !== undefined) {
    formData.append("tech", JSON.stringify(Array.isArray(body.tech) ? body.tech : []));
  }
  if (body.live !== undefined) formData.append("live", body.live || "");
  if (body.order !== undefined) formData.append("order", String(body.order ?? 0));
  if (body.isVisible !== undefined) formData.append("isVisible", String(body.isVisible ?? true));
  if (imageFile) {
    formData.append("image", imageFile);
  } else if (body.image !== undefined) {
    formData.append("image", body.image);
  }
  return formData;
}

function buildResumeFormData(body, pdfFile) {
  const formData = new FormData();
  if (body.title !== undefined) formData.append("title", body.title || "Resume");
  if (body.isActive !== undefined) formData.append("isActive", String(body.isActive ?? true));
  if (pdfFile) {
    formData.append("file", pdfFile);
  } else if (body.url !== undefined) {
    formData.append("url", body.url);
  }
  return formData;
}

export const cmsApi = {
  // Health Check
  async health() {
    return request("/health");
  },

  // --- Resume API (/api/resume) ---
  async getActiveResume() {
    const res = await fetch(`${API_BASE}/api/resume`, { cache: "no-store" });
    if (!res.ok) return null;
    const payload = await res.json().catch(() => null);
    return normalizeId(payload?.data ?? null);
  },
  async listResumes() {
    const data = await request("/api/resume/all", { cache: "no-store" }, true);
    return Array.isArray(data) ? data.map(normalizeId) : [];
  },
  async createResume(body, pdfFile = null) {
    const payload = pdfFile
      ? buildResumeFormData(body, pdfFile)
      : JSON.stringify(body);
    return normalizeId(
      await request(
        "/api/resume",
        {
          method: "POST",
          body: payload,
        },
        true
      )
    );
  },
  async updateResume(id, body, pdfFile = null) {
    const payload = pdfFile
      ? buildResumeFormData(body, pdfFile)
      : JSON.stringify(body);
    return normalizeId(
      await request(
        `/api/resume/${id}`,
        {
          method: "PATCH",
          body: payload,
        },
        true
      )
    );
  },
  async deleteResume(id) {
    return request(`/api/resume/${id}`, { method: "DELETE" }, true);
  },

  // --- Experience API (/api/experiences) ---
  async getPublicExperiences() {
    const data = await request("/api/experiences", { cache: "no-store" }, false);
    return Array.isArray(data) ? data.map(normalizeId) : [];
  },
  async listExperiences() {
    const data = await request("/api/experiences/admin", { cache: "no-store" }, true);
    return Array.isArray(data) ? data.map(normalizeId) : [];
  },
  async getExperience(id) {
    return normalizeId(await request(`/api/experiences/${id}`, { cache: "no-store" }, false));
  },
  async createExperience(body, imageFile = null) {
    const payload = imageFile
      ? buildExperienceFormData(body, imageFile)
      : JSON.stringify(body);
    return normalizeId(
      await request(
        "/api/experiences",
        {
          method: "POST",
          body: payload,
        },
        true
      )
    );
  },
  async updateExperience(id, body, imageFile = null) {
    const payload = imageFile
      ? buildExperienceFormData(body, imageFile)
      : JSON.stringify(body);
    return normalizeId(
      await request(
        `/api/experiences/${id}`,
        {
          method: "PATCH",
          body: payload,
        },
        true
      )
    );
  },
  async deleteExperience(id) {
    return request(`/api/experiences/${id}`, { method: "DELETE" }, true);
  },

  // --- Projects API (/api/projects) ---
  async getPublicProjects() {
    const data = await request("/api/projects", { cache: "no-store" }, false);
    return Array.isArray(data) ? data.map(normalizeId) : [];
  },
  async listProjects() {
    const data = await request("/api/projects/admin", { cache: "no-store" }, true);
    return Array.isArray(data) ? data.map(normalizeId) : [];
  },
  async getProject(id) {
    return normalizeId(await request(`/api/projects/${id}`, { cache: "no-store" }, false));
  },
  async createProject(body, imageFile = null) {
    const payload = imageFile
      ? buildProjectFormData(body, imageFile)
      : JSON.stringify(body);
    return normalizeId(
      await request(
        "/api/projects",
        {
          method: "POST",
          body: payload,
        },
        true
      )
    );
  },
  async updateProject(id, body, imageFile = null) {
    const payload = imageFile
      ? buildProjectFormData(body, imageFile)
      : JSON.stringify(body);
    return normalizeId(
      await request(
        `/api/projects/${id}`,
        {
          method: "PATCH",
          body: payload,
        },
        true
      )
    );
  },
  async deleteProject(id) {
    return request(`/api/projects/${id}`, { method: "DELETE" }, true);
  },
};
