"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
  Pencil,
  Trash2,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import {
  formatDate,
  isAuthError,
  isOverdue,
  parseTagsInput,
  toDateInputValue,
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
  TagList,
  ToastNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../../components/ConsolePrimitives";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
];

function TaskForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    description: initial?.description || "",
    deadline: toDateInputValue(initial?.deadline),
    status: initial?.status || "pending",
    tags: Array.isArray(initial?.tags) ? initial.tags.join(", ") : "",
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Task name is required.");
    try {
      await onSubmit({
        name: form.name.trim(),
        description: form.description.trim(),
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        status: form.status,
        tags: parseTagsInput(form.tags),
      });
    } catch (err) {
      setError(err.message || "Failed to save task.");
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
        <label className={labelClass} htmlFor="task-name">Task Name *</label>
        <input
          id="task-name"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Ship console UI"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="task-desc">Description</label>
        <textarea
          id="task-desc"
          rows={3}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Optional details..."
          className={`${inputClass} resize-none`}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="task-deadline">Deadline (optional)</label>
          <input
            id="task-deadline"
            type="date"
            value={form.deadline}
            onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="task-status">Status</label>
          <select
            id="task-status"
            value={form.status}
            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            className={inputClass}
          >
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="task-tags">Tags (comma separated)</label>
        <input
          id="task-tags"
          value={form.tags}
          onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          placeholder="work, urgent"
          className={inputClass}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Task" : "Create Task"}
        </button>
      </div>
    </form>
  );
}

export default function TasksFeature() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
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
      const data = await consoleApi.listTasks({ search, status });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listTasks({ search, status });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load tasks.");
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

  const handleToggle = async (item) => {
    try {
      const updated = await consoleApi.updateTaskStatus(item.id);
      if (status && updated.status !== status) {
        setItems((prev) => prev.filter((t) => t.id !== item.id));
      } else {
        setItems((prev) => prev.map((t) => (t.id === item.id ? updated : t)));
      }
    } catch (err) {
      setError(err.message || "Failed to toggle task status.");
    }
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateTask(modal.item.id, payload);
        setItems((prev) => prev.map((t) => (t.id === modal.item.id ? updated : t)));
        flash("Task updated.");
      } else {
        const created = await consoleApi.createTask(payload);
        if (!status || created.status === status) {
          setItems((prev) => [created, ...prev]);
        }
        flash("Task created.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete task "${item.name}"?`)) return;
    try {
      await consoleApi.deleteTask(item.id);
      setItems((prev) => prev.filter((t) => t.id !== item.id));
      flash("Task deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete task.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Track pending and completed tasks with deadlines and quick status toggles."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="New Task"
      />

      <div className="mb-5 space-y-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search tasks..."
        />
        <FilterPills options={STATUS_OPTIONS} value={status} onChange={setStatus} />
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading tasks..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks found"
          description={search || status ? "No tasks match your filters." : "Add your first task to stay on track."}
          actionLabel={search || status ? undefined : "New Task"}
          onAction={search || status ? undefined : () => setModal({ item: null })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const done = item.status === "completed";
            const overdue = isOverdue(item.deadline, item.status);
            return (
              <article
                key={item.id}
                className={`flex flex-col rounded-2xl border p-5 transition ${
                  done
                    ? "border-emerald-500/25 bg-emerald-500/[0.03]"
                    : overdue
                    ? "border-red-500/35 bg-red-500/[0.03]"
                    : "border-neutral-800/90 bg-black hover:border-neutral-700"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    aria-label={done ? "Mark as pending" : "Mark as completed"}
                    className={`mt-0.5 shrink-0 transition ${
                      done ? "text-emerald-400" : "text-neutral-500 hover:text-yellow-400"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <h3
                      className={`text-base font-semibold ${
                        done ? "line-through text-neutral-400" : "text-white"
                      }`}
                    >
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-neutral-400">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <StatusBadge tone={done ? "green" : overdue ? "red" : "yellow"}>
                    {done ? "Completed" : overdue ? "Overdue" : "Pending"}
                  </StatusBadge>
                  {item.deadline && (
                    <span className="inline-flex items-center gap-1 font-mono text-[13px] text-neutral-400">
                      <Calendar className="h-3 w-3 text-neutral-500" />
                      {formatDate(item.deadline)}
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <TagList tags={item.tags} />
                </div>

                <div className="mt-auto flex items-center justify-end gap-1.5 border-t border-neutral-900 pt-4">
                  <ActionIconButton
                    onClick={() => setModal({ item })}
                    icon={Pencil}
                    title="Edit task"
                  />
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete task"
                    variant="danger"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modal && (
        <ConsoleModal
          title={modal.item ? "Edit Task" : "New Task"}
          onClose={() => setModal(null)}
        >
          <TaskForm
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
