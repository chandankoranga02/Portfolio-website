"use client";

import {
  ArrowDown,
  ArrowUp,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  ImageOff,
  Pencil,
  Trash2,
} from "lucide-react";

export default function ProjectsPanel({
  items,
  onEdit,
  onDelete,
  onToggleVisibility,
  onMove,
}) {
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-800 bg-neutral-900/20 py-20 text-center">
        <p className="text-base font-medium text-neutral-300">No projects yet</p>
        <p className="mt-1 text-sm text-neutral-500">
          Click &ldquo;Add Project&rdquo; to create your first project card.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item, idx) => (
        <article
          key={item.id}
          className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900/50 transition hover:border-neutral-700 hover:bg-neutral-900/75"
        >
          {/* Large Image Preview */}
          <div className="relative h-48 w-full overflow-hidden border-b border-neutral-800 bg-neutral-950 sm:h-52">
            {item.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={item.image}
                alt={item.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-neutral-600">
                <ImageOff className="h-8 w-8" />
              </div>
            )}

            <div className="absolute left-3 top-3 flex items-center gap-2">
              <span className="rounded-lg bg-black/75 px-2 py-1 font-mono text-sm font-medium text-neutral-200 backdrop-blur">
                #{item.order ?? idx + 1}
              </span>
              <span
                className={`rounded-lg px-2.5 py-1 text-sm font-medium backdrop-blur ${
                  item.isVisible
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "bg-neutral-900/80 text-neutral-400 border border-neutral-700"
                }`}
              >
                {item.isVisible ? "Visible" : "Hidden"}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <h3 className="text-lg font-semibold text-neutral-100">
              {item.name}
            </h3>

            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-400">
              {item.desc}
            </p>

            {(item.tech || []).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {item.tech.map((t, i) => (
                  <span
                    key={`${item.id}-t-${i}`}
                    className="rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-sm text-neutral-300"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* Links Row */}
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-neutral-800/80 pt-4">
              {item.github && (
                <a
                  href={item.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-sm font-medium text-neutral-300 hover:border-neutral-600 hover:text-white transition"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  GitHub
                </a>
              )}
              {item.live && (
                <a
                  href={item.live}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-400/30 bg-yellow-400/10 px-3 py-1.5 text-sm font-medium text-yellow-400 hover:bg-yellow-400/20 transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Live Demo
                </a>
              )}
            </div>

            {/* Action Bar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onMove(item, -1)}
                  disabled={idx === 0}
                  title="Move up"
                  className="rounded-lg border border-neutral-800 bg-neutral-950 p-2 text-neutral-400 hover:border-neutral-600 hover:text-white disabled:opacity-30 transition"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onMove(item, 1)}
                  disabled={idx === items.length - 1}
                  title="Move down"
                  className="rounded-lg border border-neutral-800 bg-neutral-950 p-2 text-neutral-400 hover:border-neutral-600 hover:text-white disabled:opacity-30 transition"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleVisibility(item)}
                  title={item.isVisible ? "Hide from portfolio" : "Show on portfolio"}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-2 text-sm font-medium text-neutral-300 hover:border-yellow-400/50 hover:text-yellow-400 transition"
                >
                  {item.isVisible ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">
                    {item.isVisible ? "Hide" : "Show"}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-100 hover:border-yellow-400/60 hover:text-yellow-400 transition"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  title="Delete project"
                  className="rounded-lg border border-neutral-800 bg-neutral-950 p-2 text-neutral-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
