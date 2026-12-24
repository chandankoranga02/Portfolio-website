"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Eye,
  Film,
  Pencil,
  Trash2,
  Upload,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import {
  formatBytes,
  formatDate,
  formatDuration,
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

const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100 MB per consoleapis.md

function VideoForm({ initial, onSubmit, onCancel, saving }) {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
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
    if (!selected.type.startsWith("video/")) {
      return setError("Please choose a valid video file.");
    }
    if (selected.size > MAX_VIDEO_SIZE) {
      return setError("Video must be 100 MB or smaller.");
    }
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!initial && !file) return setError("Please select a video file.");

    try {
      if (initial) {
        // Per consoleapis.md, PATCH /api/console/videos/:id accepts JSON metadata only.
        await onSubmit({
          title: form.title.trim(),
          description: form.description.trim(),
          tags: parseTagsInput(form.tags),
        });
      } else {
        const fd = new FormData();
        fd.append("video", file);
        if (form.title.trim()) fd.append("title", form.title.trim());
        fd.append("description", form.description.trim());
        if (form.folder.trim()) fd.append("folder", form.folder.trim());
        fd.append("tags", JSON.stringify(parseTagsInput(form.tags)));
        await onSubmit(fd);
      }
    } catch (err) {
      setError(err.message || "Failed to save video.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}

      {!initial && (
        <>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-900/50 text-neutral-400 hover:border-yellow-400/60 hover:text-neutral-200 transition"
          >
            <Upload className="h-5 w-5 text-yellow-400" />
            <span className="text-[15px] font-medium">
              {file ? file.name : "Click to select video"}
            </span>
            <span className="text-sm text-neutral-500">
              {file ? formatBytes(file.size) : "Any video/* format · max 100 MB"}
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="vid-title">Title</label>
          <input
            id="vid-title"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Demo Recording"
            className={inputClass}
          />
        </div>
        {!initial && (
          <div>
            <label className={labelClass} htmlFor="vid-folder">Folder</label>
            <input
              id="vid-folder"
              value={form.folder}
              onChange={(e) => setForm((p) => ({ ...p, folder: e.target.value }))}
              placeholder="console/videos"
              className={inputClass}
            />
          </div>
        )}
      </div>
      <div>
        <label className={labelClass} htmlFor="vid-tags">Tags (comma separated)</label>
        <input
          id="vid-tags"
          value={form.tags}
          onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          placeholder="demo, tutorial"
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="vid-desc">Description</label>
        <textarea
          id="vid-desc"
          rows={3}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Optional description..."
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Uploading..." : initial ? "Update Metadata" : "Upload Video"}
        </button>
      </div>
    </form>
  );
}

export default function VideosFeature() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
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
      const data = await consoleApi.listVideos({ search });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load videos.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listVideos({ search });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load videos.");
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
        const updated = await consoleApi.updateVideo(modal.item.id, payload);
        setItems((prev) => prev.map((v) => (v.id === modal.item.id ? updated : v)));
        flash("Video metadata updated.");
      } else {
        const created = await consoleApi.createVideo(payload);
        setItems((prev) => [created, ...prev]);
        flash("Video uploaded.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete video "${item.title || "Untitled"}" from Cloudinary and database?`)) return;
    try {
      await consoleApi.deleteVideo(item.id);
      setItems((prev) => prev.filter((v) => v.id !== item.id));
      flash("Video deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete video.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Videos"
        description="Private video archive backed by Cloudinary (max 100 MB per video)."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ mode: "form", item: null })}
        addLabel="Upload Video"
      />

      <div className="mb-5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search videos by title, description, or tag..."
        />
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading videos..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Film}
          title="No videos uploaded"
          description={search ? "No videos match your search." : "Upload your first recording or clip."}
          actionLabel={search ? undefined : "Upload Video"}
          onAction={search ? undefined : () => setModal({ mode: "form", item: null })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-800/90 bg-black transition hover:border-neutral-700"
            >
              <div className="relative h-48 w-full overflow-hidden border-b border-neutral-900 bg-neutral-950">
                <video
                  src={item.url}
                  poster={item.thumbnailUrl || undefined}
                  preload="metadata"
                  muted
                  className="h-full w-full object-cover"
                />
                {item.duration ? (
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 font-mono text-xs text-neutral-100 backdrop-blur">
                    {formatDuration(item.duration)}
                  </span>
                ) : null}
                {item.format && (
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-xs uppercase text-neutral-200 backdrop-blur">
                    {item.format}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="truncate text-base font-semibold text-white">
                  {item.title || "Untitled video"}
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
                    {formatBytes(item.size)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <ActionIconButton
                      onClick={() => setModal({ mode: "view", item })}
                      icon={Eye}
                      title="Play video"
                      variant="accent"
                    />
                    <ActionIconButton
                      onClick={() => setModal({ mode: "form", item })}
                      icon={Pencil}
                      title="Edit metadata"
                    />
                    <ActionIconButton
                      onClick={() => handleDelete(item)}
                      icon={Trash2}
                      title="Delete video"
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
          title={modal.item ? "Edit Video Metadata" : "Upload Video"}
          subtitle={modal.item ? "Update title, description, or tags." : "Uploads to Cloudinary (console/videos)."}
          onClose={() => setModal(null)}
        >
          <VideoForm
            initial={modal.item}
            onSubmit={handleSave}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </ConsoleModal>
      )}

      {modal?.mode === "view" && modal.item && (
        <ConsoleModal
          title={modal.item.title || "Video Player"}
          subtitle={`${formatDate(modal.item.createdAt)} · ${formatDuration(modal.item.duration)} · ${formatBytes(modal.item.size)}`}
          maxWidth="max-w-3xl"
          onClose={() => setModal(null)}
        >
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-neutral-800 bg-black">
              <video
                src={modal.item.url}
                controls
                autoPlay
                className="max-h-[65vh] w-full"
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
                Open Raw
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
