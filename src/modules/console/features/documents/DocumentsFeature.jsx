"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ExternalLink,
  Eye,
  FileText,
  Pencil,
  Trash2,
  Upload,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import {
  formatBytes,
  formatDate,
  isAuthError,
  parseTagsInput,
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

const MAX_DOC_SIZE = 50 * 1024 * 1024; // 50 MB per consoleapis.md

function DocumentForm({ initial, onSubmit, onCancel, saving }) {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    name: initial?.name || "",
    description: initial?.description || "",
    category: initial?.category || "",
    tags: Array.isArray(initial?.tags) ? initial.tags.join(", ") : "",
  });
  const [error, setError] = useState("");

  const handleFile = (selected) => {
    if (!selected) return;
    setError("");
    if (selected.size > MAX_DOC_SIZE) {
      setError("File must be 50 MB or smaller.");
      return;
    }
    setFile(selected);
    setForm((p) => ({
      ...p,
      name: p.name.trim() ? p.name : selected.name,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!initial && !file) return setError("Please choose a file to upload.");
    try {
      const fd = new FormData();
      if (file) fd.append("file", file);
      if (form.name.trim()) fd.append("name", form.name.trim());
      fd.append("description", form.description.trim());
      fd.append("category", form.category.trim());
      fd.append("tags", JSON.stringify(parseTagsInput(form.tags)));

      await onSubmit(fd, !initial || Boolean(file));
    } catch (err) {
      setError(err.message || "Failed to save document.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-900/50 px-4 py-6 text-center hover:border-yellow-400/60 transition"
      >
        <Upload className="h-5 w-5 text-yellow-400" />
        <span className="text-[15px] font-medium text-neutral-200">
          {file ? file.name : initial ? "Click to replace file (optional)" : "Click to select any file"}
        </span>
        <span className="text-sm text-neutral-500">
          {file ? formatBytes(file.size) : "Any file type · max 50 MB"}
        </span>
      </button>
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div>
        <label className={labelClass} htmlFor="doc-name">Name</label>
        <input
          id="doc-name"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Defaults to original filename"
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="doc-category">Category</label>
          <input
            id="doc-category"
            value={form.category}
            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            placeholder="Certificates / Invoices / IDs"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="doc-tags">Tags (comma separated)</label>
          <input
            id="doc-tags"
            value={form.tags}
            onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
            placeholder="college, pdf, 2026"
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="doc-desc">Description</label>
        <textarea
          id="doc-desc"
          rows={3}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Optional notes about this document..."
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Uploading..." : initial ? "Update Document" : "Upload Document"}
        </button>
      </div>
    </form>
  );
}

export default function DocumentsFeature() {
  const [items, setItems] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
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
    const unique = [...new Set(list.map((d) => d.category).filter(Boolean))];
    setAllCategories((prev) => [...new Set([...prev, ...unique])].sort());
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const data = await consoleApi.listDocuments({ search, category });
      setItems(data);
      syncCategories(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load documents.");
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listDocuments({ search, category });
        if (!cancelled) {
          setItems(data);
          syncCategories(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load documents.");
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

  const handleSave = async (formData) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateDocument(modal.item.id, formData);
        setItems((prev) => prev.map((d) => (d.id === modal.item.id ? updated : d)));
        syncCategories([updated]);
        flash("Document updated.");
      } else {
        const created = await consoleApi.createDocument(formData);
        setItems((prev) => [created, ...prev]);
        syncCategories([created]);
        flash("Document uploaded.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete document "${item.name}" from Cloudinary and database?`)) return;
    try {
      await consoleApi.deleteDocument(item.id);
      setItems((prev) => prev.filter((d) => d.id !== item.id));
      flash("Document deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete document.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Store any file type securely on Cloudinary (up to 50 MB per file)."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="Upload Document"
      />

      <div className="mb-5 space-y-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search documents..."
        />
        {allCategories.length > 0 && (
          <FilterPills options={categoryOptions} value={category} onChange={setCategory} />
        )}
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading documents..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents found"
          description={search || category ? "Try clearing your filters." : "Upload your first PDF, archive, spreadsheet, or file."}
          actionLabel={search || category ? undefined : "Upload Document"}
          onAction={search || category ? undefined : () => setModal({ item: null })}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-800/90 bg-black divide-y divide-neutral-800/80">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 px-4 py-4 transition hover:bg-neutral-950 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-yellow-400">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-white">
                      {item.name || "Untitled document"}
                    </h3>
                    {item.category && <StatusBadge tone="blue">{item.category}</StatusBadge>}
                  </div>
                  {item.description && (
                    <p className="line-clamp-1 text-sm text-neutral-400">
                      {item.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[13px] font-mono text-neutral-500">
                    {item.format && <span>{String(item.format).toUpperCase()}</span>}
                    {item.size ? <span>{formatBytes(item.size)}</span> : null}
                    {item.createdAt && <span>{formatDate(item.createdAt)}</span>}
                  </div>
                  <TagList tags={item.tags} />
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 pl-12 sm:pl-0">
                {item.url && (
                  <>
                    <ActionIconButton
                      href={item.url}
                      icon={Eye}
                      title="View document"
                      variant="accent"
                    />
                    <ActionIconButton
                      href={item.url}
                      icon={ExternalLink}
                      title="Open in new tab"
                    />
                  </>
                )}
                <ActionIconButton
                  onClick={() => setModal({ item })}
                  icon={Pencil}
                  title="Edit document"
                />
                <ActionIconButton
                  onClick={() => handleDelete(item)}
                  icon={Trash2}
                  title="Delete document"
                  variant="danger"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <ConsoleModal
          title={modal.item ? "Edit Document" : "Upload Document"}
          subtitle="Files are uploaded to Cloudinary as raw assets."
          onClose={() => setModal(null)}
        >
          <DocumentForm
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
