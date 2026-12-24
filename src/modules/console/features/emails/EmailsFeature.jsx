"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Eye,
  Mail,
  Paperclip,
  Pencil,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import {
  formatBytes,
  formatDateTime,
  isAuthError,
} from "../../utils/formatters";
import {
  ActionIconButton,
  ConsoleModal,
  EmptyState,
  ErrorBanner,
  FilterPills,
  LoadingState,
  PageHeader,
  SearchInput,
  StatusBadge,
  ToastNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../../components/ConsolePrimitives";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "sent", label: "Sent" },
  { value: "draft", label: "Drafts" },
  { value: "failed", label: "Failed" },
];

const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_SIZE = 50 * 1024 * 1024;

function statusTone(status) {
  if (status === "sent") return "green";
  if (status === "failed") return "red";
  if (status === "draft") return "yellow";
  return "neutral";
}

function EmailComposerForm({ initial, onSaveDraft, onSendNow, onCancel, saving }) {
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    fromEmail: initial?.fromEmail || "",
    toEmail: initial?.toEmail || "",
    subject: initial?.subject || "",
    body: initial?.body || "",
  });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");

  const addFiles = (fileList) => {
    setError("");
    const incoming = Array.from(fileList || []);
    if (files.length + incoming.length > MAX_ATTACHMENTS) {
      setError(`Maximum ${MAX_ATTACHMENTS} attachments allowed.`);
      return;
    }
    const oversized = incoming.find((f) => f.size > MAX_ATTACHMENT_SIZE);
    if (oversized) {
      setError(`"${oversized.name}" exceeds the 50 MB limit.`);
      return;
    }
    setFiles((prev) => [...prev, ...incoming]);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const buildPayload = () => {
    if (files.length > 0) {
      const fd = new FormData();
      if (form.fromEmail.trim()) fd.append("fromEmail", form.fromEmail.trim());
      fd.append("toEmail", form.toEmail.trim());
      fd.append("subject", form.subject.trim());
      fd.append("body", form.body);
      files.forEach((file) => fd.append("attachments", file));
      return fd;
    }
    return {
      ...(form.fromEmail.trim() ? { fromEmail: form.fromEmail.trim() } : {}),
      toEmail: form.toEmail.trim(),
      subject: form.subject.trim(),
      body: form.body,
    };
  };

  const validate = () => {
    if (!form.toEmail.trim()) return "Recipient email is required.";
    if (!form.subject.trim()) return "Subject is required.";
    if (!form.body.trim()) return "Body is required.";
    return "";
  };

  const handleAction = async (mode) => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    try {
      const payload = buildPayload();
      if (mode === "send") await onSendNow(payload);
      else await onSaveDraft(payload);
    } catch (submitErr) {
      setError(submitErr.message || "Email request failed.");
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleAction(initial ? "draft" : "send");
      }}
      className="space-y-4"
    >
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="em-to">To *</label>
          <input
            id="em-to"
            type="email"
            value={form.toEmail}
            onChange={(e) => setForm((p) => ({ ...p, toEmail: e.target.value }))}
            placeholder="someone@example.com"
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="em-from">From (optional)</label>
          <input
            id="em-from"
            type="email"
            value={form.fromEmail}
            onChange={(e) => setForm((p) => ({ ...p, fromEmail: e.target.value }))}
            placeholder="Defaults to EMAIL_FROM"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="em-subject">Subject *</label>
        <input
          id="em-subject"
          value={form.subject}
          onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
          placeholder="Project update"
          className={inputClass}
          required
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="em-body">Body (HTML or plain text) *</label>
        <textarea
          id="em-body"
          rows={6}
          value={form.body}
          onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
          placeholder="Write your email..."
          className={`${inputClass} resize-y`}
          required
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={labelClass}>Attachments (max 5 files, 50 MB each)</span>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-sm text-neutral-300 hover:border-yellow-400/50 hover:text-yellow-400 transition"
          >
            <Paperclip className="h-3.5 w-3.5" />
            Attach File
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
        {files.length > 0 && (
          <div className="space-y-1.5">
            {files.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-1.5 text-sm"
              >
                <span className="truncate text-neutral-200">
                  {f.name}{" "}
                  <span className="font-mono text-neutral-500">
                    ({formatBytes(f.size)})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  aria-label="Remove attachment"
                  className="ml-2 text-neutral-500 hover:text-red-400 transition"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => handleAction("draft")}
          className={secondaryBtnClass}
        >
          {saving ? "Saving..." : initial ? "Update Draft" : "Save Draft"}
        </button>
        {!initial && (
          <button
            type="button"
            disabled={saving}
            onClick={() => handleAction("send")}
            className={primaryBtnClass}
          >
            <Send className="h-4 w-4" />
            {saving ? "Sending..." : "Send Now"}
          </button>
        )}
      </div>
    </form>
  );
}

export default function EmailsFeature() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingId, setSendingId] = useState("");
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null); // { mode: "compose" | "view", item }

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((p) => (p === msg ? "" : p)), 3000);
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const data = await consoleApi.listEmails({ search, status });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load emails.");
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listEmails({ search, status });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load emails.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, status]);

  const handleSaveDraft = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateEmailDraft(modal.item.id, payload);
        setItems((prev) => prev.map((e) => (e.id === modal.item.id ? updated : e)));
        flash("Draft updated.");
      } else {
        const created = await consoleApi.saveEmailDraft(payload);
        if (!status || created.status === status) {
          setItems((prev) => [created, ...prev]);
        }
        flash("Draft saved.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSendNow = async (payload) => {
    setSaving(true);
    try {
      const created = await consoleApi.sendEmail(payload);
      if (!status || created.status === status) {
        setItems((prev) => [created, ...prev]);
      }
      flash("Email sent via Resend.");
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSendDraft = async (item) => {
    if (!window.confirm(`Send draft "${item.subject}" to ${item.toEmail}?`)) return;
    setSendingId(item.id);
    try {
      const updated = await consoleApi.sendSavedDraft(item.id);
      if (status && updated.status !== status) {
        setItems((prev) => prev.filter((e) => e.id !== item.id));
      } else {
        setItems((prev) => prev.map((e) => (e.id === item.id ? updated : e)));
      }
      flash("Draft sent successfully.");
    } catch (err) {
      setError(err.message || "Failed to send draft.");
    } finally {
      setSendingId("");
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete email "${item.subject}"?`)) return;
    try {
      await consoleApi.deleteEmail(item.id);
      setItems((prev) => prev.filter((e) => e.id !== item.id));
      flash("Email deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete email.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Emails"
        description="Compose drafts or send emails immediately via Resend with Cloudinary attachments."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ mode: "compose", item: null })}
        addLabel="Compose Email"
      />

      <div className="mb-5 space-y-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search subject, recipient, or body..."
        />
        <FilterPills options={STATUS_OPTIONS} value={status} onChange={setStatus} />
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading emails..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No emails found"
          description={search || status ? "No emails match your filters." : "Compose your first draft or send an email."}
          actionLabel={search || status ? undefined : "Compose Email"}
          onAction={search || status ? undefined : () => setModal({ mode: "compose", item: null })}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-800/90 bg-black divide-y divide-neutral-800/80">
          {items.map((item) => {
            const isDraft = item.isDraft || item.status === "draft";
            const attachmentCount = Array.isArray(item.attachments) ? item.attachments.length : 0;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-4 transition hover:bg-neutral-950 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={statusTone(item.status)}>
                      {item.status || (isDraft ? "draft" : "sent")}
                    </StatusBadge>
                    <h3 className="truncate text-base font-semibold text-white">
                      {item.subject}
                    </h3>
                    {attachmentCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-mono text-xs text-neutral-400">
                        <Paperclip className="h-3 w-3" />
                        {attachmentCount}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-400">
                    <span className="truncate font-mono">To: {item.toEmail}</span>
                    <span className="font-mono text-[13px] text-neutral-500">
                      {formatDateTime(item.sentDate || item.updatedAt || item.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <ActionIconButton
                    onClick={() => setModal({ mode: "view", item })}
                    icon={Eye}
                    title="View email"
                    variant="accent"
                  />
                  {isDraft && (
                    <>
                      <ActionIconButton
                        onClick={() => handleSendDraft(item)}
                        disabled={sendingId === item.id}
                        icon={Send}
                        title="Send draft"
                        variant="success"
                      />
                      <ActionIconButton
                        onClick={() => setModal({ mode: "compose", item })}
                        icon={Pencil}
                        title="Edit draft"
                      />
                    </>
                  )}
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete email"
                    variant="danger"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal?.mode === "compose" && (
        <ConsoleModal
          title={modal.item ? "Edit Email Draft" : "Compose Email"}
          subtitle="Attachments upload to Cloudinary (console/email-attachments)."
          maxWidth="max-w-2xl"
          onClose={() => setModal(null)}
        >
          <EmailComposerForm
            initial={modal.item}
            onSaveDraft={handleSaveDraft}
            onSendNow={handleSendNow}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </ConsoleModal>
      )}

      {modal?.mode === "view" && modal.item && (
        <ConsoleModal
          title={modal.item.subject}
          subtitle={`To: ${modal.item.toEmail} · ${formatDateTime(modal.item.sentDate || modal.item.createdAt)}`}
          maxWidth="max-w-2xl"
          onClose={() => setModal(null)}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-400">
              <StatusBadge tone={statusTone(modal.item.status)}>
                {modal.item.status || "sent"}
              </StatusBadge>
              {modal.item.fromEmail && (
                <span className="font-mono">From: {modal.item.fromEmail}</span>
              )}
            </div>

            <div className="rounded-xl border border-neutral-800 bg-black p-4">
              <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-6 text-neutral-200">
                {modal.item.body}
              </pre>
            </div>

            {Array.isArray(modal.item.attachments) && modal.item.attachments.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-neutral-400">Attachments</p>
                <div className="space-y-1.5">
                  {modal.item.attachments.map((att, idx) => (
                    <a
                      key={`${att.url}-${idx}`}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/50 px-3.5 py-2 text-sm text-neutral-200 hover:border-yellow-400/50 hover:text-yellow-300 transition"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Paperclip className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
                        <span className="truncate">{att.name}</span>
                        <span className="font-mono text-neutral-500">
                          {formatBytes(att.size)}
                        </span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
              {(modal.item.isDraft || modal.item.status === "draft") && (
                <button
                  type="button"
                  onClick={() => handleSendDraft(modal.item)}
                  className={primaryBtnClass}
                >
                  <Send className="h-4 w-4" />
                  Send Draft
                </button>
              )}
              <button
                type="button"
                onClick={() => setModal(null)}
                className={secondaryBtnClass}
              >
                Close
              </button>
            </div>
          </div>
        </ConsoleModal>
      )}
    </div>
  );
}
