"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookmarkCheck,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import { formatDate, isAuthError } from "../../utils/formatters";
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

const COMPLETION_OPTIONS = [
  { value: "", label: "All" },
  { value: "false", label: "Open" },
  { value: "true", label: "Completed" },
];

function BucketForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    category: initial?.category || "",
    group: initial?.group || "",
    rank: initial?.rank ?? 0,
    description: initial?.description || "",
    isCompleted: Boolean(initial?.isCompleted),
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Goal name is required.");
    if (!form.category.trim()) return setError("Category is required.");
    try {
      await onSubmit({
        name: form.name.trim(),
        category: form.category.trim(),
        group: form.group.trim(),
        rank: Number(form.rank) || 0,
        description: form.description.trim(),
        isCompleted: Boolean(form.isCompleted),
      });
    } catch (err) {
      setError(err.message || "Failed to save bucket list item.");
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
        <label className={labelClass} htmlFor="bl-name">Goal Name *</label>
        <input
          id="bl-name"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Visit Ladakh"
          className={inputClass}
          required
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass} htmlFor="bl-cat">Category *</label>
          <input
            id="bl-cat"
            value={form.category}
            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            placeholder="Travel"
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="bl-group">Group</label>
          <input
            id="bl-group"
            value={form.group}
            onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))}
            placeholder="2026"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="bl-rank">Rank</label>
          <input
            id="bl-rank"
            type="number"
            min={0}
            value={form.rank}
            onChange={(e) => setForm((p) => ({ ...p, rank: e.target.value }))}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="bl-desc">Description</label>
        <textarea
          id="bl-desc"
          rows={3}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Notes or milestones..."
          className={`${inputClass} resize-none`}
        />
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3 text-sm text-neutral-200">
        <input
          type="checkbox"
          checked={form.isCompleted}
          onChange={(e) => setForm((p) => ({ ...p, isCompleted: e.target.checked }))}
          className="h-4 w-4 accent-yellow-400"
        />
        Mark as completed
      </label>
      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Goal" : "Add Goal"}
        </button>
      </div>
    </form>
  );
}

export default function BucketListFeature() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [completed, setCompleted] = useState("");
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

  const refreshCategories = useCallback(async () => {
    try {
      const cats = await consoleApi.listBucketCategories();
      setCategories(cats);
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const [data, cats] = await Promise.all([
        consoleApi.listBucketList({ category, completed }),
        consoleApi.listBucketCategories().catch(() => []),
      ]);
      setItems(data);
      setCategories(cats);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load bucket list.");
    } finally {
      setLoading(false);
    }
  }, [category, completed]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [data, cats] = await Promise.all([
          consoleApi.listBucketList({ category, completed }),
          consoleApi.listBucketCategories().catch(() => []),
        ]);
        if (!cancelled) {
          setItems(data);
          setCategories(cats);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load bucket list.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [category, completed]);

  const categoryOptions = useMemo(
    () => [
      { value: "", label: "All Categories" },
      ...categories.map((c) => ({ value: c, label: c })),
    ],
    [categories]
  );

  const handleToggle = async (item) => {
    try {
      const updated = await consoleApi.toggleBucketItem(item.id);
      if (completed === "true" && !updated.isCompleted) {
        setItems((prev) => prev.filter((b) => b.id !== item.id));
      } else if (completed === "false" && updated.isCompleted) {
        setItems((prev) => prev.filter((b) => b.id !== item.id));
      } else {
        setItems((prev) => prev.map((b) => (b.id === item.id ? updated : b)));
      }
    } catch (err) {
      setError(err.message || "Failed to toggle goal.");
    }
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateBucketItem(modal.item.id, payload);
        setItems((prev) =>
          prev
            .map((b) => (b.id === modal.item.id ? updated : b))
            .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
        );
        flash("Goal updated.");
      } else {
        const created = await consoleApi.createBucketItem(payload);
        setItems((prev) =>
          [...prev, created].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
        );
        flash("Goal added.");
      }
      refreshCategories();
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from bucket list?`)) return;
    try {
      await consoleApi.deleteBucketItem(item.id);
      setItems((prev) => prev.filter((b) => b.id !== item.id));
      refreshCategories();
      flash("Goal deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete goal.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Bucket List"
        description="Ranked personal goals sorted by priority with completion tracking."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="Add Goal"
      />

      <div className="mb-5 flex flex-col gap-3">
        <FilterPills options={COMPLETION_OPTIONS} value={completed} onChange={setCompleted} />
        {categories.length > 0 && (
          <FilterPills options={categoryOptions} value={category} onChange={setCategory} />
        )}
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading bucket list..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookmarkCheck}
          title="No goals found"
          description={category || completed ? "Try clearing your filters." : "Add your first dream or milestone."}
          actionLabel={category || completed ? undefined : "Add Goal"}
          onAction={category || completed ? undefined : () => setModal({ item: null })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className={`flex flex-col rounded-2xl border p-5 transition ${
                item.isCompleted
                  ? "border-emerald-500/25 bg-emerald-500/[0.03]"
                  : "border-neutral-800/90 bg-black hover:border-neutral-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    aria-label={item.isCompleted ? "Mark open" : "Mark completed"}
                    className={`mt-0.5 shrink-0 transition ${
                      item.isCompleted
                        ? "text-emerald-400"
                        : "text-neutral-500 hover:text-yellow-400"
                    }`}
                  >
                    {item.isCompleted ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <h3
                      className={`text-base font-semibold ${
                        item.isCompleted ? "line-through text-neutral-400" : "text-white"
                      }`}
                    >
                      {item.name}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <StatusBadge tone="yellow">{item.category}</StatusBadge>
                      {item.group && <StatusBadge>{item.group}</StatusBadge>}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-mono text-[13px] text-neutral-400">
                  #{item.rank ?? 0}
                </span>
              </div>

              {item.description && (
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-neutral-400">
                  {item.description}
                </p>
              )}

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-900 pt-4">
                <span className="font-mono text-[13px] text-neutral-500">
                  {item.isCompleted && item.completedAt
                    ? `Done ${formatDate(item.completedAt)}`
                    : item.isCompleted
                    ? "Completed"
                    : "Open"}
                </span>
                <div className="flex items-center gap-1.5">
                  <ActionIconButton
                    onClick={() => setModal({ item })}
                    icon={Pencil}
                    title="Edit goal"
                  />
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete goal"
                    variant="danger"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modal && (
        <ConsoleModal
          title={modal.item ? "Edit Goal" : "Add Goal"}
          onClose={() => setModal(null)}
        >
          <BucketForm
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
