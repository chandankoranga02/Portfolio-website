"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Mail,
  Pencil,
  Phone,
  Trash2,
  Users,
} from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import { isAuthError, maskValue } from "../../utils/formatters";
import {
  ActionIconButton,
  ConsoleModal,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  SearchInput,
  ToastNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../../components/ConsolePrimitives";

function ContactForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    phoneNumber: initial?.phoneNumber || "",
    email: initial?.email || "",
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Name is required.");
    if (!form.phoneNumber.trim()) return setError("Phone number is required.");
    try {
      await onSubmit({
        name: form.name.trim(),
        phoneNumber: form.phoneNumber.trim(),
        email: form.email.trim(),
      });
    } catch (err) {
      setError(err.message || "Failed to save contact.");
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
        <label className={labelClass} htmlFor="contact-name">Name *</label>
        <input
          id="contact-name"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Rahul Sharma"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="contact-phone">Phone Number *</label>
        <input
          id="contact-phone"
          value={form.phoneNumber}
          onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
          placeholder="+919876543210"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="contact-email">Email (optional)</label>
        <input
          id="contact-email"
          type="email"
          value={form.email}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          placeholder="rahul@example.com"
          className={inputClass}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : initial ? "Update Contact" : "Add Contact"}
        </button>
      </div>
    </form>
  );
}

export default function ContactsFeature() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [copiedKey, setCopiedKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null); // { item | null }

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((p) => (p === msg ? "" : p)), 3000);
  };

  const fetchItems = useCallback(async (q = search) => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const data = await consoleApi.listContacts({ search: q });
      setItems(data);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load contacts.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await consoleApi.listContacts({ search });
        if (!cancelled) {
          setItems(data);
          setError("");
          setNeedsAuth(false);
        }
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load contacts.");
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

  const toggleReveal = (id) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyText = async (key, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? "" : p)), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal?.item) {
        const updated = await consoleApi.updateContact(modal.item.id, payload);
        setItems((prev) => prev.map((c) => (c.id === modal.item.id ? updated : c)));
        flash("Contact updated.");
      } else {
        const created = await consoleApi.createContact(payload);
        setItems((prev) =>
          [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
        );
        flash("Contact added.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete contact "${item.name}"?`)) return;
    try {
      await consoleApi.deleteContact(item.id);
      setItems((prev) => prev.filter((c) => c.id !== item.id));
      flash("Contact deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete contact.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Contacts"
        description="Phone numbers and emails are masked by default — click the eye button to reveal."
        count={items.length}
        onRefresh={() => fetchItems(search)}
        loading={loading}
        onAdd={() => setModal({ item: null })}
        addLabel="Add Contact"
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search name, phone, or email..."
        />
      </div>

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={() => fetchItems(search)} />
      <ToastNotice message={notice} />

      {loading && items.length === 0 ? (
        <LoadingState label="Loading contacts..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No contacts found"
          description={search ? "Try adjusting your search query." : "Add your first contact to keep details handy and masked."}
          actionLabel={search ? undefined : "Add Contact"}
          onAction={search ? undefined : () => setModal({ item: null })}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-800/90 bg-black divide-y divide-neutral-800/80">
          {items.map((item) => {
            const revealed = revealedIds.has(item.id);
            const copyId = `phone-${item.id}`;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-4 transition hover:bg-neutral-950 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900 text-sm font-semibold uppercase text-yellow-400">
                      {(item.name || "?").slice(0, 1)}
                    </span>
                    <h3 className="truncate text-base font-semibold text-white">
                      {item.name}
                    </h3>
                  </div>

                  <div className="flex flex-col gap-1.5 pl-10 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-neutral-300">
                      <Phone className="h-3.5 w-3.5 text-neutral-500" />
                      {revealed ? item.phoneNumber : maskValue(item.phoneNumber, 10)}
                    </span>
                    {item.email && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-neutral-400">
                        <Mail className="h-3.5 w-3.5 text-neutral-500" />
                        {revealed ? item.email : "••••••••@••••"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions: View (Eye), Copy, Edit, Delete */}
                <div className="flex shrink-0 items-center gap-1.5 pl-10 sm:pl-0">
                  <ActionIconButton
                    onClick={() => toggleReveal(item.id)}
                    icon={revealed ? EyeOff : Eye}
                    title={revealed ? "Hide details" : "Reveal details"}
                    variant={revealed ? "accent" : "default"}
                  />
                  <ActionIconButton
                    onClick={() => copyText(copyId, item.phoneNumber)}
                    icon={copiedKey === copyId ? Check : Copy}
                    title="Copy phone number"
                    variant={copiedKey === copyId ? "success" : "default"}
                  />
                  <ActionIconButton
                    onClick={() => setModal({ item })}
                    icon={Pencil}
                    title="Edit contact"
                  />
                  <ActionIconButton
                    onClick={() => handleDelete(item)}
                    icon={Trash2}
                    title="Delete contact"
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
          title={modal.item ? "Edit Contact" : "Add Contact"}
          subtitle="Saved securely in your private console."
          onClose={() => setModal(null)}
        >
          <ContactForm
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
