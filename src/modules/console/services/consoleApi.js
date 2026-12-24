import { API_BASE, getAuthHeaders } from "@/lib/auth/authClient";

const CONSOLE_BASE = `${API_BASE}/api/console`;

function normalizeId(item) {
  if (!item || typeof item !== "object") return item;
  if (item.id) return item;
  if (item._id) return { ...item, id: item._id };
  return item;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      sp.set(key, String(value).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

async function consoleRequest(path, { method = "GET", body, params } = {}) {
  const isFormData = body instanceof FormData;
  const headers = {
    ...getAuthHeaders("console"),
    ...(!isFormData && body !== undefined ? { "Content-Type": "application/json" } : {}),
  };

  const res = await fetch(`${CONSOLE_BASE}${path}${buildQuery(params)}`, {
    method,
    headers,
    cache: "no-store",
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(payload?.error || payload?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return payload?.data ?? payload;
}

function normalizeList(data) {
  return Array.isArray(data) ? data.map(normalizeId) : [];
}

export const consoleApi = {
  // 0. Overview
  getOverview() {
    return consoleRequest("/overview");
  },

  // 1. Contacts
  async listContacts(params) {
    return normalizeList(await consoleRequest("/contacts", { params }));
  },
  async getContact(id) {
    return normalizeId(await consoleRequest(`/contacts/${id}`));
  },
  async createContact(body) {
    return normalizeId(await consoleRequest("/contacts", { method: "POST", body }));
  },
  async updateContact(id, body) {
    return normalizeId(await consoleRequest(`/contacts/${id}`, { method: "PATCH", body }));
  },
  deleteContact(id) {
    return consoleRequest(`/contacts/${id}`, { method: "DELETE" });
  },

  // 2. Photos
  async listPhotos(params) {
    return normalizeList(await consoleRequest("/photos", { params }));
  },
  async getPhoto(id) {
    return normalizeId(await consoleRequest(`/photos/${id}`));
  },
  async createPhoto(formData) {
    return normalizeId(await consoleRequest("/photos", { method: "POST", body: formData }));
  },
  async updatePhoto(id, body) {
    return normalizeId(await consoleRequest(`/photos/${id}`, { method: "PATCH", body }));
  },
  deletePhoto(id) {
    return consoleRequest(`/photos/${id}`, { method: "DELETE" });
  },

  // 3. Videos
  async listVideos(params) {
    return normalizeList(await consoleRequest("/videos", { params }));
  },
  async getVideo(id) {
    return normalizeId(await consoleRequest(`/videos/${id}`));
  },
  async createVideo(formData) {
    return normalizeId(await consoleRequest("/videos", { method: "POST", body: formData }));
  },
  async updateVideo(id, body) {
    return normalizeId(await consoleRequest(`/videos/${id}`, { method: "PATCH", body }));
  },
  deleteVideo(id) {
    return consoleRequest(`/videos/${id}`, { method: "DELETE" });
  },

  // 4. Documents
  async listDocuments(params) {
    return normalizeList(await consoleRequest("/documents", { params }));
  },
  async getDocument(id) {
    return normalizeId(await consoleRequest(`/documents/${id}`));
  },
  async createDocument(formData) {
    return normalizeId(await consoleRequest("/documents", { method: "POST", body: formData }));
  },
  async updateDocument(id, body) {
    return normalizeId(await consoleRequest(`/documents/${id}`, { method: "PATCH", body }));
  },
  deleteDocument(id) {
    return consoleRequest(`/documents/${id}`, { method: "DELETE" });
  },

  // 5. Emails
  async listEmails(params) {
    return normalizeList(await consoleRequest("/emails", { params }));
  },
  async getEmail(id) {
    return normalizeId(await consoleRequest(`/emails/${id}`));
  },
  async saveEmailDraft(body) {
    return normalizeId(await consoleRequest("/emails/draft", { method: "POST", body }));
  },
  async sendEmail(body) {
    return normalizeId(await consoleRequest("/emails/send", { method: "POST", body }));
  },
  async updateEmailDraft(id, body) {
    return normalizeId(await consoleRequest(`/emails/${id}`, { method: "PATCH", body }));
  },
  async sendSavedDraft(id) {
    return normalizeId(await consoleRequest(`/emails/${id}/send`, { method: "POST" }));
  },
  deleteEmail(id) {
    return consoleRequest(`/emails/${id}`, { method: "DELETE" });
  },

  // 6. Notes
  async listNotes(params) {
    return normalizeList(await consoleRequest("/notes", { params }));
  },
  async getNote(id) {
    return normalizeId(await consoleRequest(`/notes/${id}`));
  },
  async createNote(body) {
    return normalizeId(await consoleRequest("/notes", { method: "POST", body }));
  },
  async updateNote(id, body) {
    return normalizeId(await consoleRequest(`/notes/${id}`, { method: "PATCH", body }));
  },
  deleteNote(id) {
    return consoleRequest(`/notes/${id}`, { method: "DELETE" });
  },

  // 7. Links
  async listLinks(params) {
    return normalizeList(await consoleRequest("/links", { params }));
  },
  async getLink(id) {
    return normalizeId(await consoleRequest(`/links/${id}`));
  },
  async createLink(body) {
    return normalizeId(await consoleRequest("/links", { method: "POST", body }));
  },
  async updateLink(id, body) {
    return normalizeId(await consoleRequest(`/links/${id}`, { method: "PATCH", body }));
  },
  deleteLink(id) {
    return consoleRequest(`/links/${id}`, { method: "DELETE" });
  },

  // 8. Passwords
  async listPasswords(params) {
    return normalizeList(await consoleRequest("/passwords", { params }));
  },
  async getPassword(id, { reveal = false } = {}) {
    return normalizeId(
      await consoleRequest(`/passwords/${id}`, {
        params: reveal ? { reveal: "true" } : undefined,
      })
    );
  },
  async createPassword(body) {
    return normalizeId(await consoleRequest("/passwords", { method: "POST", body }));
  },
  async updatePassword(id, body) {
    return normalizeId(await consoleRequest(`/passwords/${id}`, { method: "PATCH", body }));
  },
  deletePassword(id) {
    return consoleRequest(`/passwords/${id}`, { method: "DELETE" });
  },

  // 9. Email Notifications
  async listNotifications(params) {
    return normalizeList(await consoleRequest("/email-notifications", { params }));
  },
  async getNotification(id) {
    return normalizeId(await consoleRequest(`/email-notifications/${id}`));
  },
  async createNotification(body) {
    return normalizeId(await consoleRequest("/email-notifications", { method: "POST", body }));
  },
  async updateNotification(id, body) {
    return normalizeId(
      await consoleRequest(`/email-notifications/${id}`, { method: "PATCH", body })
    );
  },
  async cancelNotification(id) {
    return normalizeId(
      await consoleRequest(`/email-notifications/${id}/cancel`, { method: "POST" })
    );
  },
  deleteNotification(id) {
    return consoleRequest(`/email-notifications/${id}`, { method: "DELETE" });
  },

  // 10. API Keys
  async listApiKeys(params) {
    return normalizeList(await consoleRequest("/api-keys", { params }));
  },
  async listApiKeyGroups() {
    const data = await consoleRequest("/api-keys/groups");
    return Array.isArray(data) ? data : [];
  },
  async getApiKey(id, { reveal = false } = {}) {
    return normalizeId(
      await consoleRequest(`/api-keys/${id}`, {
        params: reveal ? { reveal: "true" } : undefined,
      })
    );
  },
  async createApiKey(body) {
    return normalizeId(await consoleRequest("/api-keys", { method: "POST", body }));
  },
  async updateApiKey(id, body) {
    return normalizeId(await consoleRequest(`/api-keys/${id}`, { method: "PATCH", body }));
  },
  deleteApiKey(id) {
    return consoleRequest(`/api-keys/${id}`, { method: "DELETE" });
  },

  // 11. Bucket List
  async listBucketList(params) {
    return normalizeList(await consoleRequest("/bucket-list", { params }));
  },
  async listBucketCategories() {
    const data = await consoleRequest("/bucket-list/categories");
    return Array.isArray(data) ? data : [];
  },
  async getBucketItem(id) {
    return normalizeId(await consoleRequest(`/bucket-list/${id}`));
  },
  async createBucketItem(body) {
    return normalizeId(await consoleRequest("/bucket-list", { method: "POST", body }));
  },
  async updateBucketItem(id, body) {
    return normalizeId(await consoleRequest(`/bucket-list/${id}`, { method: "PATCH", body }));
  },
  async toggleBucketItem(id) {
    return normalizeId(await consoleRequest(`/bucket-list/${id}/toggle`, { method: "PATCH" }));
  },
  deleteBucketItem(id) {
    return consoleRequest(`/bucket-list/${id}`, { method: "DELETE" });
  },

  // 12. Tasks
  async listTasks(params) {
    return normalizeList(await consoleRequest("/tasks", { params }));
  },
  async getTask(id) {
    return normalizeId(await consoleRequest(`/tasks/${id}`));
  },
  async createTask(body) {
    return normalizeId(await consoleRequest("/tasks", { method: "POST", body }));
  },
  async updateTask(id, body) {
    return normalizeId(await consoleRequest(`/tasks/${id}`, { method: "PATCH", body }));
  },
  async updateTaskStatus(id, status) {
    return normalizeId(
      await consoleRequest(`/tasks/${id}/status`, {
        method: "PATCH",
        ...(status ? { body: { status } } : {}),
      })
    );
  },
  deleteTask(id) {
    return consoleRequest(`/tasks/${id}`, { method: "DELETE" });
  },
};
