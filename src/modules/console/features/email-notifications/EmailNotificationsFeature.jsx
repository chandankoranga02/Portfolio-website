"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Bell,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import {
  formatDateTime,
  isAuthError,
  toDateTimeLocalValue,
} from "../../utils/formatters";
import {
  ActionIconButton,
  ConsoleModal,
  EmptyState,
  ErrorBanner,
  FilterPills,
  LoadingState,
  PageHeader,
  StatusBadge,
  ToastNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../../components/ConsolePrimitives";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "scheduled", label: "Scheduled" },
  { value: "processing", label: "Processing" },
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

function statusTone(status) {
  if (status === "sent") return "green";
  if (status === "failed") return "red";
  if (status === "scheduled") return "yellow";
  if (status === "processing") return "blue";
  return "neutral";
}

function NotificationForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    subject: initial?.subject || "",
    bodyText: initial?.bodyText || "",
    scheduledTime: toDateTimeLocalValue(initial?.scheduledTime),
    toEmail: initial?.toEmail || "",
    fromEmail: initial?.fromEmail || "",
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.subject.trim()) return setError("Subject is required.");
    if (!form.bodyText.trim()) return setError("Message body is required.");
    if (!form.scheduledTime) return setError("Scheduled time is required.");
    try {
      await onSubmit({
        subject: form.subject.trim(),
        bodyText: form.bodyText.trim(),
        scheduledTime: new Date(form.scheduledTime).toISOString(),
        ...(form.toEmail.trim() ? { toEmail: form.toEmail.trim() } : {}),
        ...(form.fromEmail.trim() ? { fromEmail: form.fromEmail.trim() } : {}),
      });
    } catch (err) {
      setError(err.message || "Failed to save notification.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}
      <div>
        <label className={labelClass} htmlFor="nt-subject">Subject *</label>
        <input
          id="nt-subject"
          value={form.subject}
          onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
          placeholder="Renew domain / Submit assignment"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="nt-body">Message Body *</label>
        <textarea
          id="nt-body"
          rows={4}
          value={form.bodyText}
          onChange={(e) => setForm((p) => ({ ...p, bodyText: e.target.value }))}
          placeholder="Reminder message..."
          className={`${inputClass} resize-none`}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="nt-time">Scheduled Time *</label>
        <input
          id="nt-time"
          type="datetime-local"
          value={form.scheduledTime}
          onChange={(e) => setForm((p) => ({ ...p, scheduledTime: e.target.value }))}
          className={inputClass}
          required
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="nt-to">To Email (optional)</label>
          <input
            id="nt-to"
            type="email"
            value={form.toEmail}
            onChange={(e) => setForm((p) => ({ ...p, toEmail: e.target.value }))}
            placeholder="Defaults to owner email"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="nt-from">From Email (optional)</label>
          <input
            id="nt-from"
            type="email"
            value={form.fromEmail}
            onChange={(e) => setForm((p) => ({ ...p, fromEmail: e.target.value }))}
            placeholder="Defaults to EMAIL_FROM"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Alert" : "Schedule Alert"}
        </button>
      </div>
    </form>
  );
}

export default function EmailNotificationsFeature() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((p) => (p === msg ? "" : p)), 3000);
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const data = await consoleApi.listNotifications({ status });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const data = await consoleApi.listNotifications({ status });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load notifications.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [status]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateNotification(modal.item.id, payload);
        setItems((prev) => prev.map((n) => (n.id === modal.item.id ? updated : n)));
        flash("Notification updated.");
      } else {
        const created = await consoleApi.createNotification(payload);
        if (!status || created.status === status) {
          setItems((prev) =>
            [...prev, created].sort(
              (a, b) => new Date(a.scheduledTime) - new Date(b.scheduledTime)
            )
          );
        }
        flash("Notification scheduled.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (item) => {
    if (!window.confirm(`Cancel scheduled notification "${item.subject}"?`)) return;
    try {
      const updated = await consoleApi.cancelNotification(item.id);
      if (status && updated.status !== status) {
        setItems((prev) => prev.filter((n) => n.id !== item.id));
      } else {
        setItems((prev) => prev.map((n) => (n.id === item.id ? updated : n)));
      }
      flash("Notification cancelled.");
    } catch (err) {
      setError(err.message || "Failed to cancel notification.");
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete notification "${item.subject}"?`)) return;
    try {
      await consoleApi.deleteNotification(item.id);
      setItems((prev) => prev.filter((n) => n.id !== item.id));
      flash("Notification deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete notification.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Email Notifications"
        description="Schedule future email reminders stored in MongoDB (ready for BullMQ worker delivery)."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="Schedule Alert"
      />

      <div className="mb-5 space-y-3">
        <FilterPills options={STATUS_OPTIONS} value={status} onChange={setStatus} />
        <p className="text-[13px] text-neutral-500">
          Note: Delayed BullMQ/Redis dispatch is not wired yet — records are persisted and ready for scheduling.
        </p>
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading notifications..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications scheduled"
          description={status ? "No notifications match this status." : "Create your first scheduled email reminder."}
          actionLabel={status ? undefined : "Schedule Alert"}
          onAction={status ? undefined : () => setModal({ item: null })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col rounded-2xl border border-neutral-800/90 bg-black p-5 transition hover:border-neutral-700"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-white">{item.subject}</h3>
                <StatusBadge tone={statusTone(item.status)}>
                  {item.status || "scheduled"}
                </StatusBadge>
              </div>

              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-400">
                {item.bodyText}
              </p>

              <div className="mt-4 space-y-1 text-[13px] font-mono text-neutral-500">
                <p className="inline-flex items-center gap-1.5 text-neutral-300">
                  <Clock className="h-3.5 w-3.5 text-yellow-400/80" />
                  {formatDateTime(item.scheduledTime)}
                </p>
                {item.toEmail && <p className="truncate">To: {item.toEmail}</p>}
              </div>

              <div className="mt-auto flex items-center justify-end gap-1.5 border-t border-neutral-900 pt-4">
                {item.status === "scheduled" && (
                  <ActionIconButton
                    onClick={() => handleCancel(item)}
                    icon={Ban}
                    title="Cancel notification"
                    variant="accent"
                  />
                )}
                <ActionIconButton
                  onClick={() => setModal({ item })}
                  icon={Pencil}
                  title="Edit notification"
                />
                <ActionIconButton
                  onClick={() => handleDelete(item)}
                  icon={Trash2}
                  title="Delete notification"
                  variant="danger"
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {modal && (
        <ConsoleModal
          title={modal.item ? "Edit Notification" : "Schedule Email Notification"}
          subtitle="Persisted in MongoDB ready for automated dispatch."
          onClose={() => setModal(null)}
        >
          <NotificationForm
            initial={modal.item}
            onSubmit={handleSave}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </ConsoleModal>
      )}
    </div>
  );
}
