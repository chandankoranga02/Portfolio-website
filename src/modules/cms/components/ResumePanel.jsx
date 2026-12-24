"use client";

import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Pencil,
  Trash2,
} from "lucide-react";

export default function ResumePanel({
  items,
  onEdit,
  onDelete,
  onSetActive,
}) {
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-800 bg-neutral-900/20 py-20 text-center">
        <p className="text-base font-medium text-neutral-300">No resume uploaded yet</p>
        <p className="mt-1 text-sm text-neutral-500">
          Click &ldquo;Upload / Add Resume&rdquo; to add your Cloudinary or PDF link.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {items.map((item) => (
        <article
          key={item.id}
          className={`flex flex-col rounded-2xl border p-6 transition ${
            item.isActive
              ? "border-emerald-500/40 bg-emerald-500/[0.04]"
              : "border-neutral-800 bg-neutral-900/50 hover:border-neutral-700"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                  item.isActive
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : "border-neutral-800 bg-neutral-950 text-neutral-400"
                }`}
              >
                <FileText className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold text-neutral-100">
                  {item.title || "Resume"}
                </h3>
                {item.fileName && (
                  <p className="mt-0.5 truncate text-sm text-neutral-400">
                    {item.fileName}
                  </p>
                )}
              </div>
            </div>

            {item.isActive ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-sm font-medium text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Active
              </span>
            ) : (
              <span className="shrink-0 rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1 text-sm font-medium text-neutral-400">
                Inactive
              </span>
            )}
          </div>

          <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5">
            <p className="truncate font-mono text-sm text-neutral-400">
              {item.url}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-400/30 bg-yellow-400/10 px-3.5 py-2 text-sm font-medium text-yellow-400 hover:bg-yellow-400/20 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Resume
              </a>

              {!item.isActive && (
                <button
                  type="button"
                  onClick={() => onSetActive(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-950 px-3.5 py-2 text-sm font-medium text-neutral-200 hover:border-emerald-500/40 hover:text-emerald-400 transition"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Set Active
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3.5 py-2 text-sm font-medium text-neutral-100 hover:border-yellow-400/60 hover:text-yellow-400 transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                Update
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                title="Delete resume"
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm font-medium text-neutral-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Delete</span>
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
