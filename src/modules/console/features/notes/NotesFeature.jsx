"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, StickyNote, Trash2 } from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import { formatDate, isAuthError, parseTagsInput } from "../../utils/formatters";
import {
  ActionIconButton,
  ConsoleModal,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  SearchInput,
  TagList,
  ToastNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../../components/ConsolePrimitives";

const NOTE_COLORS = [
  { label: "Neutral", value: "#27272a" },
  { label: "Yellow", value: "#facc15" },
  { label: "Emerald", value: "#34d399" },
  { label: "Sky", value: "#38bdf8" },
  { label: "Rose", value: "#fb7185" },
  { label: "Purple", value: "#c084fc" },
];

function NoteForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    title: initial?.title || "",
    body: initial?.body || "",
    tags: Array.isArray(initial?.tags) ? initial.tags.join(", ") : "",
    color: initial?.color || "#27272a",
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) return setError("Title is required.");
    if (!form.body.trim()) return setError("Note body is required.");
    try {
      await onSubmit({
        title: form.title.trim(),
        body: form.body.trim(),
        tags: parseTagsInput(form.tags),
        color: form.color,
      });
    } catch (err) {
      setError(err.message || "Failed to save note.");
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
        <label className={labelClass} htmlFor="note-title">Title *</label>
        <input
          id="note-title"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Meeting notes / Ideas"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="note-body">Body *</label>
        <textarea
          id="note-body"
          rows={6}
          value={form.body}
          onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
          placeholder="Write your note here..."
          className={`${inputClass} resize-y`}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="note-tags">Tags (comma separated)</label>
        <input
          id="note-tags"
          value={form.tags}
          onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          placeholder="ideas, project, personal"
          className={inputClass}
        />
      </div>
      <div>
        <span className={labelClass}>Accent Color</span>
        <div className="flex flex-wrap gap-2">
          {NOTE_COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setForm((p) => ({ ...p, color: c.value }))}
              title={c.label}
              className={`h-7 w-7 rounded-full border-2 transition ${
                form.color === c.value ? "border-white scale-110" : "border-transparent opacity-70 hover:opacity-100"
              }`}
              style={{ backgroundColor: c.value }}
            />
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Note" : "Create Note"}
        </button>
      </div>
    </form>
  );
}

export default function NotesFeature() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null); // { mode: "form" | "view", item }

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((p) => (p === msg ? "" : p)), 3000);
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const data = await consoleApi.listNotes({ search });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load notes.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listNotes({ search });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load notes.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateNote(modal.item.id, payload);
        setItems((prev) => [
          updated,
          ...prev.filter((n) => n.id !== modal.item.id),
        ]);
        flash("Note updated.");
      } else {
        const created = await consoleApi.createNote(payload);
        setItems((prev) => [created, ...prev]);
        flash("Note created.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete note "${item.title}"?`)) return;
    try {
      await consoleApi.deleteNote(item.id);
      setItems((prev) => prev.filter((n) => n.id !== item.id));
      flash("Note deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete note.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Notes"
        description="Quick thoughts, snippets, and tagged notes sorted by most recently updated."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ mode: "form", item: null })}
        addLabel="New Note"
      />

      <div className="mb-5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search notes by title, body, or tag..."
        />
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading notes..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title="No notes yet"
          description={search ? "No notes match your search." : "Capture your first note or idea."}
          actionLabel={search ? undefined : "New Note"}
          onAction={search ? undefined : () => setModal({ mode: "form", item: null })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-neutral-800/90 bg-black p-5 transition hover:border-neutral-700 hover:bg-neutral-950"
            >
              <div
                className="absolute inset-x-0 top-0 h-[3px]"
                style={{ backgroundColor: item.color || "#27272a" }}
              />
              <h3 className="text-base font-semibold text-white line-clamp-1">
                {item.title}
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-400 line-clamp-5">
                {item.body}
              </p>

              <div className="mt-4">
                <TagList tags={item.tags} />
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-900 pt-4">
                <span className="font-mono text-[13px] text-neutral-500">
                  {formatDate(item.updatedAt || item.createdAt)}
                </span>
                <div className="flex items-center gap-1.5">
                  <ActionIconButton
                    onClick={() => setModal({ mode: "view", item })}
                    icon={Eye}
                    title="View note"
                    variant="accent"
                  />
                  <ActionIconButton
                    onClick={() => setModal({ mode: "form", item })}
                    icon={Pencil}
                    title="Edit note"
                  />
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete note"
                    variant="danger"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modal?.mode === "form" && (
        <ConsoleModal
          title={modal.item ? "Edit Note" : "New Note"}
          onClose={() => setModal(null)}
        >
          <NoteForm
            initial={modal.item}
            onSubmit={handleSave}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </ConsoleModal>
      )}

      {modal?.mode === "view" && modal.item && (
        <ConsoleModal
          title={modal.item.title}
          subtitle={`Updated ${formatDate(modal.item.updatedAt || modal.item.createdAt)}`}
          onClose={() => setModal(null)}
        >
          <div className="space-y-4">
            <p className="whitespace-pre-wrap text-sm leading-7 text-neutral-200">
              {modal.item.body}
            </p>
            <TagList tags={modal.item.tags} />
            <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
              <button
                type="button"
                onClick={() => setModal({ mode: "form", item: modal.item })}
                className={secondaryBtnClass}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setModal(null)}
                className={primaryBtnClass}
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
