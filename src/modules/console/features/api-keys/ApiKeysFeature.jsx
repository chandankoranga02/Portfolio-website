"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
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

function ApiKeyForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    key: initial?.key || "",
    value: initial?.value || "",
    group: initial?.group || "",
    description: initial?.description || "",
    tags: Array.isArray(initial?.tags) ? initial.tags.join(", ") : "",
  });
  const [showValue, setShowValue] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Name is required.");
    if (!form.key.trim()) return setError("Key identifier is required.");
    if (!initial && !form.value) return setError("Secret value is required.");
    try {
      const payload = {
        name: form.name.trim(),
        key: form.key.trim(),
        group: form.group.trim(),
        description: form.description.trim(),
        tags: parseTagsInput(form.tags),
      };
      if (form.value || !initial) payload.value = form.value;
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || "Failed to save API key.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="ak-name">Name *</label>
          <input
            id="ak-name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Cloudinary Cloud Secret"
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="ak-group">Provider Group</label>
          <input
            id="ak-group"
            value={form.group}
            onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))}
            placeholder="Cloudinary / OpenAI / AWS"
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="ak-key">Env Key Name *</label>
        <input
          id="ak-key"
          value={form.key}
          onChange={(e) => setForm((p) => ({ ...p, key: e.target.value }))}
          placeholder="CLOUDINARY_API_SECRET"
          className={`${inputClass} font-mono`}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="ak-value">
          Secret Value {initial ? "(leave blank to keep current)" : "*"}
        </label>
        <div className="relative">
          <input
            id="ak-value"
            type={showValue ? "text" : "password"}
            value={form.value}
            onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
            placeholder={initial ? "••••••••" : "Paste API key value"}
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
        <label className={labelClass} htmlFor="ak-tags">Tags (comma separated)</label>
        <input
          id="ak-tags"
          value={form.tags}
          onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          placeholder="prod, backend"
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="ak-desc">Description</label>
        <textarea
          id="ak-desc"
          rows={2}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Optional note..."
          className={`${inputClass} resize-none`}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Key" : "Save Key"}
        </button>
      </div>
    </form>
  );
}

export default function ApiKeysFeature() {
  const [items, setItems] = useState([]);
  const [groups, setGroups] = useState([]);
  const [search, setSearch] = useState("");
  const [activeGroup, setActiveGroup] = useState("");
  const [revealedValues, setRevealedValues] = useState({});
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

  const refreshGroups = useCallback(async () => {
    try {
      const grp = await consoleApi.listApiKeyGroups();
      setGroups(grp);
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const [data, grp] = await Promise.all([
        consoleApi.listApiKeys({ search, group: activeGroup }),
        consoleApi.listApiKeyGroups().catch(() => []),
      ]);
      setItems(data);
      setGroups(grp);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load API keys.");
    } finally {
      setLoading(false);
    }
  }, [search, activeGroup]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const [data, grp] = await Promise.all([
          consoleApi.listApiKeys({ search, group: activeGroup }),
          consoleApi.listApiKeyGroups().catch(() => []),
        ]);
        if (!cancelled) {
          setItems(data);
          setGroups(grp);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load API keys.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, activeGroup]);

  const groupOptions = useMemo(
    () => [
      { value: "", label: "All Groups" },
      ...groups
        .filter((g) => g?.group)
        .map((g) => ({ value: g.group, label: `${g.group} (${g.count})` })),
    ],
    [groups]
  );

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
      const full = await consoleApi.getApiKey(item.id, { reveal: true });
      setRevealedValues((prev) => ({ ...prev, [item.id]: full?.value ?? "" }));
    } catch (err) {
      setError(err.message || "Failed to reveal API key.");
    } finally {
      setRevealingId("");
    }
  };

  const copyValue = async (item) => {
    try {
      let value = revealedValues[item.id];
      if (value === undefined) {
        const full = await consoleApi.getApiKey(item.id, { reveal: true });
        value = full?.value ?? "";
      }
      await navigator.clipboard.writeText(value);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((p) => (p === item.id ? "" : p)), 1500);
    } catch (err) {
      setError(err.message || "Failed to copy API key.");
    }
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateApiKey(modal.item.id, payload);
        setItems((prev) => prev.map((k) => (k.id === modal.item.id ? updated : k)));
        if (payload.value !== undefined) {
          setRevealedValues((prev) => {
            const next = { ...prev };
            delete next[modal.item.id];
            return next;
          });
        }
        flash("API key updated.");
      } else {
        const created = await consoleApi.createApiKey(payload);
        setItems((prev) => [created, ...prev]);
        flash("API key saved.");
      }
      refreshGroups();
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete API key "${item.name}"?`)) return;
    try {
      await consoleApi.deleteApiKey(item.id);
      setItems((prev) => prev.filter((k) => k.id !== item.id));
      refreshGroups();
      flash("API key deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete API key.");
    }
  };

  return (
    <div>
      <PageHeader
        title="API Keys"
        description="Grouped provider keys with values masked until you reveal them."
        count={items.length}
        onRefresh={fetchItems}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="Add API Key"
      />

      <div className="mb-5 space-y-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search API keys by name, key, or provider..."
        />
        {groups.length > 0 && (
          <FilterPills options={groupOptions} value={activeGroup} onChange={setActiveGroup} />
        )}
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={fetchItems} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading API keys..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No API keys stored"
          description={search || activeGroup ? "No keys match the active filters." : "Group provider secrets cleanly under one vault."}
          actionLabel={search || activeGroup ? undefined : "Add API Key"}
          onAction={search || activeGroup ? undefined : () => setModal({ item: null })}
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
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-white">
                      {item.name}
                    </h3>
                    {item.group && <StatusBadge tone="yellow">{item.group}</StatusBadge>}
                  </div>
                  <p className="font-mono text-sm text-neutral-400">
                    {item.key}
                    <span className="mx-2 text-neutral-700">=</span>
                    <span className="text-neutral-200 break-all">
                      {isRevealed ? revealedValues[item.id] : "••••••••••••"}
                    </span>
                  </p>
                  {item.description && (
                    <p className="line-clamp-1 text-sm text-neutral-500">
                      {item.description}
                    </p>
                  )}
                  <TagList tags={item.tags} />
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <ActionIconButton
                    onClick={() => toggleReveal(item)}
                    disabled={isRevealing}
                    icon={isRevealing ? Loader2 : isRevealed ? EyeOff : Eye}
                    title={isRevealed ? "Hide key" : "Reveal key"}
                    variant={isRevealed ? "accent" : "default"}
                  />
                  <ActionIconButton
                    onClick={() => copyValue(item)}
                    icon={copiedId === item.id ? Check : Copy}
                    title="Copy secret value"
                    variant={copiedId === item.id ? "success" : "default"}
                  />
                  <ActionIconButton
                    onClick={() =>
                      setModal({
                        item:
                          revealedValues[item.id] !== undefined
                            ? { ...item, value: revealedValues[item.id] }
                            : item,
                      })
                    }
                    icon={Pencil}
                    title="Edit API key"
                  />
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete API key"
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
          title={modal.item ? "Edit API Key" : "Add API Key"}
          subtitle="Secret values stay hidden until explicitly revealed."
          onClose={() => setModal(null)}
        >
          <ApiKeyForm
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
