"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Terminal,
  X,
} from "lucide-react";
import { getActiveNavItem } from "../constants/navigation";
import ConsoleIcon from "./ConsoleIcon";

export const inputClass =
  "w-full rounded-xl border border-neutral-800 bg-neutral-900/70 px-4 py-3 text-[15px] text-neutral-100 placeholder:text-neutral-500 focus:border-yellow-400/70 focus:outline-none transition";

export const labelClass = "mb-1.5 block text-[13px] font-medium text-neutral-300";

export const primaryBtnClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-4.5 py-2.5 text-[15px] font-semibold text-black hover:bg-yellow-300 disabled:opacity-50 transition";

export const secondaryBtnClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900/80 px-4 py-2.5 text-[15px] font-medium text-neutral-200 hover:border-neutral-700 hover:text-white disabled:opacity-50 transition";

export function PageHeader({
  title,
  description,
  count,
  onAdd,
  addLabel = "Add New",
  onRefresh,
  loading = false,
  extra,
}) {
  const pathname = usePathname();
  const activeItem = getActiveNavItem(pathname);
  const showFeatureIcon = Boolean(activeItem?.iconSrc);

  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {showFeatureIcon && (
          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900/60 p-2 sm:flex">
            <ConsoleIcon
              src={activeItem.iconSrc}
              alt={activeItem.label}
              lightBackdrop={activeItem.lightBackdrop}
              className="h-10 w-10"
            />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="truncate text-3xl font-bold tracking-tight text-white">
              {title}
            </h1>
            {count !== undefined && (
              <span className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-0.5 font-mono text-[13px] text-neutral-300">
                {count}
              </span>
            )}
          </div>
          {description && (
            <p className="mt-1.5 text-[15px] text-neutral-400">{description}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {extra}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh"
            className={secondaryBtnClass}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        )}
        {onAdd && (
          <button type="button" onClick={onAdd} className={primaryBtnClass}>
            <Plus className="h-4 w-4" />
            {addLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search..." }) {
  return (
    <div className="relative flex-1 min-w-[200px]">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-neutral-800 bg-neutral-950 py-3 pl-10 pr-9 text-[15px] text-neutral-100 placeholder:text-neutral-500 focus:border-yellow-400/70 focus:outline-none transition"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-500 hover:text-neutral-200 transition"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function FilterPills({ options, value, onChange }) {
  if (!options || options.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((opt) => {
        const optValue = typeof opt === "string" ? opt : opt.value;
        const optLabel = typeof opt === "string" ? opt : opt.label;
        const active = value === optValue;
        return (
          <button
            key={optValue || "all"}
            type="button"
            onClick={() => onChange(optValue)}
            className={`rounded-lg border px-3.5 py-2 text-[13px] font-medium transition ${
              active
                ? "border-yellow-400/60 bg-yellow-400/15 text-yellow-300"
                : "border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700 hover:text-white"
            }`}
          >
            {optLabel}
          </button>
        );
      })}
    </div>
  );
}

export function ActionIconButton({
  onClick,
  href,
  title,
  icon: Icon,
  variant = "default",
  disabled = false,
  target,
}) {
  const variantClass =
    variant === "danger"
      ? "border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
      : variant === "accent"
      ? "border-yellow-400/30 bg-yellow-400/10 text-yellow-400 hover:bg-yellow-400/20"
      : variant === "success"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
      : "border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-600 hover:text-white";

  const baseClass = `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition disabled:opacity-40 ${variantClass}`;

  if (href) {
    return (
      <a
        href={href}
        target={target || "_blank"}
        rel="noopener noreferrer"
        title={title}
        aria-label={title}
        className={baseClass}
      >
        <Icon className="h-4 w-4" />
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={baseClass}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

export function StatusBadge({ children, tone = "neutral" }) {
  const tones = {
    neutral: "border-neutral-800 bg-neutral-900 text-neutral-300",
    yellow: "border-yellow-400/30 bg-yellow-400/10 text-yellow-300",
    green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    red: "border-red-500/30 bg-red-500/10 text-red-300",
    blue: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${tones[tone] || tones.neutral}`}
    >
      {children}
    </span>
  );
}

export function TagList({ tags }) {
  if (!Array.isArray(tags) || tags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag, i) => (
        <span
          key={`${tag}-${i}`}
          className="rounded-md border border-neutral-800/90 bg-neutral-900/70 px-2.5 py-1 text-xs text-neutral-300"
        >
          {tag}
        </span>
      ))}
    </div>
  );
}

export function LoadingState({ label = "Loading..." }) {
  return (
    <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-neutral-800/80 bg-neutral-950/60 py-20 text-[15px] text-neutral-400">
      <Loader2 className="h-5 w-5 animate-spin text-yellow-400" />
      {label}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-800 bg-neutral-950/40 px-6 py-16 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-500">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="text-base font-semibold text-neutral-200">{title}</p>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-neutral-400">{description}</p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`mt-5 ${primaryBtnClass}`}
        >
          <Plus className="h-4 w-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorBanner({ message, needsAuth = false, onRetry }) {
  if (!message) return null;

  if (needsAuth) {
    return (
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-yellow-400/30 bg-yellow-400/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
          <div>
            <p className="text-sm font-semibold text-yellow-200">
              Console Authentication Required
            </p>
            <p className="mt-0.5 text-xs text-neutral-400">
              Sign in via the terminal using the console environment to access this module.
            </p>
          </div>
        </div>
        <Link
          href="/terminal"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-yellow-400 px-4 py-2 text-xs font-semibold text-black hover:bg-yellow-300 transition"
        >
          <Terminal className="h-3.5 w-3.5" />
          Open Terminal
        </Link>
      </div>
    );
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-red-500/40 px-3 py-1 text-xs font-medium hover:bg-red-500/20 transition"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function ToastNotice({ message }) {
  if (!message) return null;
  return (
    <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
      {message}
    </div>
  );
}

export function ConsoleModal({ title, subtitle, onClose, maxWidth = "max-w-xl", children }) {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-t-2xl border border-neutral-800 bg-neutral-950 p-5 shadow-2xl sm:rounded-2xl sm:p-7`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-neutral-800 pb-4">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold text-white">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-[13px] text-neutral-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 rounded-xl border border-neutral-800 p-2 text-neutral-400 hover:bg-neutral-900 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
