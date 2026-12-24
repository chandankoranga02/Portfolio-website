"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Pencil,
  Trash2,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import { isAuthError, parseTagsInput } from "../../utils/formatters";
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

function PasswordForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    key: initial?.key || "",
    value: initial?.value || "",
    tags: Array.isArray(initial?.tags) ? initial.tags.join(", ") : "",
  });
  const [showValue, setShowValue] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.key.trim()) return setError("Key / label is required.");
    if (!initial && !form.value) return setError("Password value is required.");
    try {
      const payload = {
        key: form.key.trim(),
        tags: parseTagsInput(form.tags),
      };
      if (form.value || !initial) {
        payload.value = form.value;
      }
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || "Failed to save password entry.");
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
        <label className={labelClass} htmlFor="pw-key">Key / Label *</label>
        <input
          id="pw-key"
          value={form.key}
          onChange={(e) => setForm((p) => ({ ...p, key: e.target.value }))}
          placeholder="GitHub Personal / Gmail"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="pw-value">
          Password Value {initial ? "(leave blank to keep current)" : "*"}
        </label>
        <div className="relative">
          <input
            id="pw-value"
            type={showValue ? "text" : "password"}
            value={form.value}
            onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
            placeholder={initial ? "••••••••" : "Enter value"}
            autoComplete="new-password"
            className={`${inputClass} pr-10 font-mono`}
            required={!initial}
          />
          <button
            type="button"
            onClick={() => setShowValue((s) => !s)}
            aria-label={showValue ? "Hide value" : "Show value"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-400 hover:text-white transition"
          >
            {showValue ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="pw-tags">Tags (comma separated)</label>
        <input
          id="pw-tags"
          value={form.tags}
          onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          placeholder="work, social, dev"
          className={inputClass}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Entry" : "Save Entry"}
        </button>
      </div>
    </form>
  );
}

export default function PasswordsFeature() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [revealedValues, setRevealedValues] = useState({}); // { [id]: string }
  const [revealingId, setRevealingId] = useState("");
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

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const data = await consoleApi.listPasswords({ search });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load passwords.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listPasswords({ search });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load passwords.");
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

  const toggleReveal = async (item) => {
    if (Object.prototype.hasOwnProperty.call(revealedValues, item.id)) {
      setRevealedValues((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      return;
    }

    setRevealingId(item.id);
    try {
      const full = await consoleApi.getPassword(item.id, { reveal: true });
      setRevealedValues((prev) => ({ ...prev, [item.id]: full?.value ?? "" }));
    } catch (err) {
      setError(err.message || "Failed to reveal password.");
    } finally {
      setRevealingId("");
    }
  };

  const copyValue = async (item) => {
    try {
      let value = revealedValues[item.id];
      if (value === undefined) {
        const full = await consoleApi.getPassword(item.id, { reveal: true });
        value = full?.value ?? "";
      }
      await navigator.clipboard.writeText(value);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((p) => (p === item.id ? "" : p)), 1500);
    } catch (err) {
      setError(err.message || "Failed to copy password.");
    }
  };

  const openEdit = async (item) => {
    const cached = revealedValues[item.id];
    setModal({ item: cached !== undefined ? { ...item, value: cached } : item });
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updatePassword(modal.item.id, payload);
        setItems((prev) => prev.map((p) => (p.id === modal.item.id ? updated : p)));
        if (payload.value !== undefined) {
          setRevealedValues((prev) => {
            const next = { ...prev };
            delete next[modal.item.id];
            return next;
          });
        }
        flash("Password entry updated.");
      } else {
        const created = await consoleApi.createPassword(payload);
        setItems((prev) => [created, ...prev]);
        flash("Password entry saved.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete password entry "${item.key}"?`)) return;
    try {
      await consoleApi.deletePassword(item.id);
      setItems((prev) => prev.filter((p) => p.id !== item.id));
      setRevealedValues((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      flash("Password entry deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete password entry.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Password Manager"
        description="Values stay hidden as stars by default — click the eye button to fetch and reveal."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="Add Password"
      />

      <div className="mb-5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by label or tag..."
        />
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading passwords..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Lock}
          title="No password entries yet"
          description={search ? "No entries match your search." : "Store credentials with reveal-on-demand masking."}
          actionLabel={search ? undefined : "Add Password"}
          onAction={search ? undefined : () => setModal({ item: null })}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-800/90 bg-black divide-y divide-neutral-800/80">
          {items.map((item) => {
            const isRevealed = Object.prototype.hasOwnProperty.call(revealedValues, item.id);
            const isRevealing = revealingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-4 transition hover:bg-neutral-950 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900 text-yellow-400">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-semibold text-white">
                        {item.key}
                      </h3>
                      <p className="truncate font-mono text-sm text-neutral-300">
                        {isRevealed ? revealedValues[item.id] : "••••••••••••"}
                      </p>
                    </div>
                  </div>
                  <div className="pl-10">
                    <TagList tags={item.tags} />
                  </div>
                </div>

                {/* Actions: View (Eye), Copy, Edit, Delete */}
                <div className="flex shrink-0 items-center gap-1.5 pl-10 sm:pl-0">
                  <ActionIconButton
                    onClick={() => toggleReveal(item)}
                    disabled={isRevealing}
                    icon={isRevealing ? Loader2 : isRevealed ? EyeOff : Eye}
                    title={isRevealed ? "Hide password" : "Reveal password"}
                    variant={isRevealed ? "accent" : "default"}
                  />
                  <ActionIconButton
                    onClick={() => copyValue(item)}
                    icon={copiedId === item.id ? Check : Copy}
                    title="Copy password"
                    variant={copiedId === item.id ? "success" : "default"}
                  />
                  <ActionIconButton
                    onClick={() => openEdit(item)}
                    icon={Pencil}
                    title="Edit password"
                  />
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete password"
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
          title={modal.item ? "Edit Password Entry" : "Add Password Entry"}
          subtitle="Values are hidden by default in list queries (?reveal=true fetches on demand)."
          onClose={() => setModal(null)}
        >
          <PasswordForm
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
