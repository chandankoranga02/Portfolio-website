"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Pencil,
  Trash2,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import { isAuthError, isValidHttpUrl } from "../../utils/formatters";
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

function LinkForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    url: initial?.url || "",
    category: initial?.category || "",
    description: initial?.description || "",
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Name is required.");
    if (!isValidHttpUrl(form.url.trim())) {
      return setError("URL must start with http:// or https://");
    }
    try {
      await onSubmit({
        name: form.name.trim(),
        url: form.url.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
      });
    } catch (err) {
      setError(err.message || "Failed to save link.");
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
        <label className={labelClass} htmlFor="link-name">Name *</label>
        <input
          id="link-name"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Next.js Docs"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="link-url">URL *</label>
        <input
          id="link-url"
          value={form.url}
          onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))}
          placeholder="https://nextjs.org/docs"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="link-category">Category (optional)</label>
        <input
          id="link-category"
          value={form.category}
          onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
          placeholder="Docs / Tools / Inspiration"
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="link-desc">Description (optional)</label>
        <textarea
          id="link-desc"
          rows={3}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Why you saved this link..."
          className={`${inputClass} resize-none`}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Link" : "Save Link"}
        </button>
      </div>
    </form>
  );
}

export default function LinksFeature() {
  const [items, setItems] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [copiedId, setCopiedId] = useState("");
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

  const syncCategories = (list) => {
    const unique = [...new Set(list.map((l) => l.category).filter(Boolean))];
    setAllCategories((prev) => [...new Set([...prev, ...unique])].sort());
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const data = await consoleApi.listLinks({ search, category });
      setItems(data);
      syncCategories(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load links.");
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listLinks({ search, category });
        if (!cancelled) {
          setItems(data);
          syncCategories(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load links.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, category]);

  const categoryOptions = useMemo(
    () => [
      { value: "", label: "All" },
      ...allCategories.map((c) => ({ value: c, label: c })),
    ],
    [allCategories]
  );

  const toggleReveal = (id) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyUrl = async (id, url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((p) => (p === id ? "" : p)), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateLink(modal.item.id, payload);
        setItems((prev) => prev.map((l) => (l.id === modal.item.id ? updated : l)));
        syncCategories([updated]);
        flash("Link updated.");
      } else {
        const created = await consoleApi.createLink(payload);
        setItems((prev) => [created, ...prev]);
        syncCategories([created]);
        flash("Link saved.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete link "${item.name}"?`)) return;
    try {
      await consoleApi.deleteLink(item.id);
      setItems((prev) => prev.filter((l) => l.id !== item.id));
      flash("Link deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete link.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Links"
        description="Bookmarks and quick URLs with preview toggle and direct live links."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="Add Link"
      />

      <div className="mb-5 space-y-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search links by name, URL, or description..."
        />
        {allCategories.length > 0 && (
          <FilterPills options={categoryOptions} value={category} onChange={setCategory} />
        )}
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading links..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Link2}
          title="No links saved"
          description={search || category ? "No links match the active filters." : "Save your first bookmark to keep important URLs organized."}
          actionLabel={search || category ? undefined : "Add Link"}
          onAction={search || category ? undefined : () => setModal({ item: null })}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-800/90 bg-black divide-y divide-neutral-800/80">
          {items.map((item) => {
            const urlVisible = revealedIds.has(item.id);
            let hostname = item.url;
            try {
              hostname = new URL(item.url).hostname;
            } catch {
              // Keep raw string
            }
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-4 transition hover:bg-neutral-950 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-white">
                      {item.name}
                    </h3>
                    {item.category && <StatusBadge tone="yellow">{item.category}</StatusBadge>}
                  </div>
                  {item.description && (
                    <p className="line-clamp-1 text-sm text-neutral-400">
                      {item.description}
                    </p>
                  )}
                  <p className="truncate font-mono text-sm text-neutral-500">
                    {urlVisible ? item.url : hostname}
                  </p>
                </div>

                {/* Actions: Eye (toggle full URL), Live (open), Copy, Edit, Delete */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <ActionIconButton
                    onClick={() => toggleReveal(item.id)}
                    icon={urlVisible ? EyeOff : Eye}
                    title={urlVisible ? "Hide full URL" : "View full URL"}
                    variant={urlVisible ? "accent" : "default"}
                  />
                  <ActionIconButton
                    href={item.url}
                    icon={ExternalLink}
                    title="Open live link"
                    variant="accent"
                  />
                  <ActionIconButton
                    onClick={() => copyUrl(item.id, item.url)}
                    icon={copiedId === item.id ? Check : Copy}
                    title="Copy URL"
                    variant={copiedId === item.id ? "success" : "default"}
                  />
                  <ActionIconButton
                    onClick={() => setModal({ item })}
                    icon={Pencil}
                    title="Edit link"
                  />
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete link"
                    variant="danger"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <ConsoleModal
          title={modal.item ? "Edit Link" : "Add Link"}
          subtitle="URLs must start with http:// or https://."
          onClose={() => setModal(null)}
        >
          <LinkForm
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
