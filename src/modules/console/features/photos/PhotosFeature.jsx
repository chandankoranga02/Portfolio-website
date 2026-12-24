"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Eye,
  Image as ImageIcon,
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

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 MB per consoleapis.md

function PhotoForm({ initial, onSubmit, onCancel, saving }) {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initial?.url || "");
  const [form, setForm] = useState({
    title: initial?.title || "",
    description: initial?.description || "",
    folder: initial?.folder || "",
    tags: Array.isArray(initial?.tags) ? initial.tags.join(", ") : "",
  });
  const [error, setError] = useState("");

  const handleFile = (selected) => {
    if (!selected) return;
    setError("");
    if (!ALLOWED_TYPES.includes(selected.type)) {
      return setError("Only JPEG, JPG, PNG, or WebP images are allowed.");
    }
    if (selected.size > MAX_PHOTO_SIZE) {
      return setError("Photo must be 5 MB or smaller.");
    }
    setFile(selected);
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result || ""));
    reader.readAsDataURL(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!initial && !file) return setError("Please choose an image to upload.");
    try {
      const fd = new FormData();
      if (file) fd.append("image", file);
      if (form.title.trim()) fd.append("title", form.title.trim());
      fd.append("description", form.description.trim());
      if (form.folder.trim()) fd.append("folder", form.folder.trim());
      fd.append("tags", JSON.stringify(parseTagsInput(form.tags)));
      await onSubmit(fd);
    } catch (err) {
      setError(err.message || "Failed to save photo.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}

      {preview ? (
        <div className="group relative overflow-hidden rounded-xl border border-neutral-800 bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Preview" className="h-48 w-full object-cover" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-lg bg-black/80 px-3 py-1.5 text-sm font-medium text-white backdrop-blur hover:bg-black transition"
          >
            <Upload className="h-3.5 w-3.5" />
            Replace
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-900/50 text-neutral-400 hover:border-yellow-400/60 hover:text-neutral-200 transition"
        >
          <Upload className="h-5 w-5 text-yellow-400" />
          <span className="text-[15px] font-medium">Click to select photo</span>
          <span className="text-sm text-neutral-500">JPEG, PNG, WebP · max 5 MB</span>
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="photo-title">Title</label>
          <input
            id="photo-title"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Trip Photo"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="photo-folder">Folder</label>
          <input
            id="photo-folder"
            value={form.folder}
            onChange={(e) => setForm((p) => ({ ...p, folder: e.target.value }))}
            placeholder="console/photos"
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="photo-tags">Tags (comma separated)</label>
        <input
          id="photo-tags"
          value={form.tags}
          onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          placeholder="travel, 2026"
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="photo-desc">Description</label>
        <textarea
          id="photo-desc"
          rows={2}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Optional caption..."
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Uploading..." : initial ? "Update Photo" : "Upload Photo"}
        </button>
      </div>
    </form>
  );
}

export default function PhotosFeature() {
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
      const data = await consoleApi.listPhotos({ search });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load photos.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listPhotos({ search });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load photos.");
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

  const handleSave = async (formData) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updatePhoto(modal.item.id, formData);
        setItems((prev) => prev.map((p) => (p.id === modal.item.id ? updated : p)));
        flash("Photo updated.");
      } else {
        const created = await consoleApi.createPhoto(formData);
        setItems((prev) => [created, ...prev]);
        flash("Photo uploaded.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete photo "${item.title || "Untitled"}" from Cloudinary and database?`)) return;
    try {
      await consoleApi.deletePhoto(item.id);
      setItems((prev) => prev.filter((p) => p.id !== item.id));
      flash("Photo deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete photo.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Photos"
        description="Private image library backed by Cloudinary (max 5 MB per image)."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ mode: "form", item: null })}
        addLabel="Upload Photo"
      />

      <div className="mb-5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search photos by title, description, or tag..."
        />
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading photos..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No photos uploaded"
          description={search ? "No photos match your search." : "Upload your first image to the private photo vault."}
          actionLabel={search ? undefined : "Upload Photo"}
          onAction={search ? undefined : () => setModal({ mode: "form", item: null })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-800/90 bg-black transition hover:border-neutral-700"
            >
              <button
                type="button"
                onClick={() => setModal({ mode: "view", item })}
                className="relative h-48 w-full overflow-hidden border-b border-neutral-900 bg-neutral-950 text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.title || "Photo"}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {item.format && (
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-xs uppercase text-neutral-200 backdrop-blur">
                    {item.format}
                  </span>
                )}
              </button>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="truncate text-base font-semibold text-white">
                  {item.title || "Untitled photo"}
                </h3>
                {item.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-neutral-400">
                    {item.description}
                  </p>
                )}
                <div className="mt-3">
                  <TagList tags={item.tags} />
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-900 pt-3">
                  <span className="font-mono text-[13px] text-neutral-500">
                    {item.width && item.height ? `${item.width}×${item.height} · ` : ""}
                    {formatBytes(item.size)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <ActionIconButton
                      onClick={() => setModal({ mode: "view", item })}
                      icon={Eye}
                      title="Preview photo"
                      variant="accent"
                    />
                    <ActionIconButton
                      onClick={() => setModal({ mode: "form", item })}
                      icon={Pencil}
                      title="Edit photo"
                    />
                    <ActionIconButton
                      onClick={() => handleDelete(item)}
                      icon={Trash2}
                      title="Delete photo"
                      variant="danger"
                    />
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modal?.mode === "form" && (
        <ConsoleModal
          title={modal.item ? "Edit Photo" : "Upload Photo"}
          subtitle="Stored on Cloudinary (console/photos)."
          onClose={() => setModal(null)}
        >
          <PhotoForm
            initial={modal.item}
            onSubmit={handleSave}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </ConsoleModal>
      )}

      {modal?.mode === "view" && modal.item && (
        <ConsoleModal
          title={modal.item.title || "Photo Preview"}
          subtitle={`${formatDate(modal.item.createdAt)} · ${formatBytes(modal.item.size)}`}
          maxWidth="max-w-3xl"
          onClose={() => setModal(null)}
        >
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-neutral-800 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={modal.item.url}
                alt={modal.item.title || "Photo"}
                className="max-h-[65vh] w-full object-contain"
              />
            </div>
            {modal.item.description && (
              <p className="text-sm text-neutral-300">{modal.item.description}</p>
            )}
            <TagList tags={modal.item.tags} />
            <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
              <a
                href={modal.item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={secondaryBtnClass}
              >
                <ExternalLink className="h-4 w-4" />
                Open Original
              </a>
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
