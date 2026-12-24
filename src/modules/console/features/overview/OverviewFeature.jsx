"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { consoleApi } from "../../services/consoleApi";
import { isAuthError } from "../../utils/formatters";
import ConsoleIcon from "../../components/ConsoleIcon";
import {
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/ConsolePrimitives";

const MODULE_CARD_GROUPS = [
  {
    title: "Vault & Records",
    items: [
      {
        key: "contacts",
        label: "Contacts",
        href: "/console/contacts",
        iconSrc: "/console-icons/contacts.png",
        accent: "from-blue-500/15 via-neutral-950 to-black",
        desc: "Masked phone & email book",
      },
      {
        key: "passwords",
        label: "Passwords",
        href: "/console/passwords",
        iconSrc: "/console-icons/passwords.png",
        accent: "from-orange-500/15 via-neutral-950 to-black",
        desc: "Reveal-on-demand credentials",
      },
      {
        key: "apiKeys",
        label: "API Keys",
        href: "/console/api-keys",
        iconSrc: "/console-icons/api-keys.png",
        accent: "from-emerald-500/15 via-neutral-950 to-black",
        desc: "Grouped provider keys",
      },
      {
        key: "links",
        label: "Links",
        href: "/console/links",
        iconSrc: "/console-icons/links.png",
        accent: "from-sky-500/15 via-neutral-950 to-black",
        desc: "Saved bookmarks & URLs",
      },
      {
        key: "documents",
        label: "Documents",
        href: "/console/documents",
        iconSrc: "/console-icons/documents.png",
        accent: "from-amber-500/15 via-neutral-950 to-black",
        desc: "Cloud file archive",
      },
    ],
  },
  {
    title: "Workspace, Media & Messaging",
    items: [
      {
        key: "notes",
        label: "Notes",
        href: "/console/notes",
        iconSrc: "/console-icons/notes.png",
        accent: "from-purple-500/15 via-neutral-950 to-black",
        desc: "Tagged quick notes",
      },
      {
        key: "photos",
        label: "Photos",
        href: "/console/photos",
        iconSrc: "/console-icons/photos.png",
        accent: "from-yellow-500/15 via-neutral-950 to-black",
        desc: "Cloudinary image vault",
      },
      {
        key: "videos",
        label: "Videos",
        href: "/console/videos",
        iconSrc: "/console-icons/videos.png",
        accent: "from-rose-500/15 via-neutral-950 to-black",
        desc: "Cloudinary video vault",
      },
      {
        key: "emails",
        label: "Emails",
        href: "/console/emails",
        iconSrc: "/console-icons/emails.png",
        lightBackdrop: true,
        accent: "from-neutral-700/25 via-neutral-950 to-black",
        desc: "Drafts & sent messages",
      },
      {
        key: "scheduledNotifications",
        label: "Notifications",
        href: "/console/email-notifications",
        iconSrc: "/console-icons/notifications.png",
        accent: "from-indigo-500/15 via-neutral-950 to-black",
        desc: "Scheduled email alerts",
      },
    ],
  },
];

function ProgressCard({
  iconSrc,
  title,
  href,
  primaryLabel,
  primaryValue,
  totalValue,
  secondaryText,
  accent,
}) {
  const pct = totalValue > 0 ? Math.round((primaryValue / totalValue) * 100) : 0;

  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-800/90 bg-black transition duration-300 hover:-translate-y-0.5 hover:border-yellow-400/50 hover:shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
    >
      {/* Top Visual Banner */}
      <div
        className={`flex h-28 items-center justify-between border-b border-neutral-800/80 bg-gradient-to-br ${accent} px-6`}
      >
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-black/30 p-2 backdrop-blur-sm transition duration-300 group-hover:scale-105">
          <ConsoleIcon src={iconSrc} alt={title} className="h-16 w-16" />
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold text-white">{pct}%</p>
          <p className="text-[13px] text-neutral-400">complete</p>
        </div>
      </div>

      {/* Info Footer */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-white group-hover:text-yellow-400 transition">
              {title}
            </h3>
            <p className="mt-0.5 text-sm text-neutral-400">{secondaryText}</p>
          </div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-neutral-600 transition group-hover:translate-x-0.5 group-hover:text-yellow-400" />
        </div>

        <div className="mt-4">
          <p className="mb-2 text-lg font-bold tracking-tight text-white">
            {primaryValue}
            <span className="ml-1.5 text-sm font-normal text-neutral-500">
              / {totalValue} {primaryLabel}
            </span>
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-900">
            <div
              className="h-full rounded-full bg-yellow-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

function ModuleCard({ item, value }) {
  return (
    <Link
      href={item.href}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-800/90 bg-black transition duration-300 hover:-translate-y-1 hover:border-yellow-400/50 hover:shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
    >
      {/* Fixed-height Photo / Icon Stage */}
      <div
        className={`relative flex h-28 w-full shrink-0 items-center justify-center border-b border-neutral-800/80 bg-gradient-to-br ${item.accent} sm:h-32`}
      >
        <ConsoleIcon
          src={item.iconSrc}
          alt={item.label}
          lightBackdrop={item.lightBackdrop}
          className="h-16 w-16 transition duration-300 group-hover:scale-110 sm:h-[72px] sm:w-[72px]"
        />
      </div>

      {/* Info Area */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate text-base font-semibold text-white group-hover:text-yellow-400 transition">
            {item.label}
          </h3>
          <span className="shrink-0 font-mono text-2xl font-bold text-white">
            {value}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-neutral-400">
          {item.desc}
        </p>
      </div>
    </Link>
  );
}

export default function OverviewFeature() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsAuth(false);
    try {
      const overview = await consoleApi.getOverview();
      setData(overview);
    } catch (err) {
      setNeedsAuth(isAuthError(err));
      setError(err.message || "Failed to load dashboard overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const overview = await consoleApi.getOverview();
        if (!cancelled) setData(overview);
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(isAuthError(err));
          setError(err.message || "Failed to load dashboard overview.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const tasksPending = data?.tasks?.pending ?? 0;
  const tasksCompleted = data?.tasks?.completed ?? 0;
  const tasksTotal = tasksPending + tasksCompleted;

  const bucketTotal = data?.bucketList?.total ?? 0;
  const bucketCompleted = data?.bucketList?.completed ?? 0;

  const totalVaultItems = data
    ? (data.contacts ?? 0) +
      (data.photos ?? 0) +
      (data.videos ?? 0) +
      (data.documents ?? 0) +
      (data.emails ?? 0) +
      (data.notes ?? 0) +
      (data.links ?? 0) +
      (data.passwords ?? 0) +
      (data.scheduledNotifications ?? 0) +
      (data.apiKeys ?? 0) +
      bucketTotal +
      tasksTotal
    : 0;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of your private vault, media storage, workspace, and messaging."
        onRefresh={load}
        loading={loading}
      />

      <ErrorBanner message={error} needsAuth={needsAuth} onRetry={load} />

      {loading && !data ? (
        <LoadingState label="Loading console overview..." />
      ) : data ? (
        <div className="space-y-9">
          {/* Hero Summary & Progress Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-neutral-800/90 bg-gradient-to-br from-neutral-950 via-black to-neutral-950 p-6">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                  Total Stored Records
                </p>
                <p className="mt-3 font-mono text-5xl font-bold tracking-tight text-white">
                  {totalVaultItems}
                </p>
                <p className="mt-2 text-sm text-neutral-400">
                  Across 12 active console modules
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  href="/console/tasks"
                  className="rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2 text-sm font-medium text-neutral-200 hover:border-yellow-400/50 hover:text-yellow-400 transition"
                >
                  {tasksPending} Pending Tasks
                </Link>
                <Link
                  href="/console/email-notifications"
                  className="rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2 text-sm font-medium text-neutral-200 hover:border-yellow-400/50 hover:text-yellow-400 transition"
                >
                  {data.scheduledNotifications ?? 0} Alerts
                </Link>
              </div>
            </div>

            <ProgressCard
              iconSrc="/console-icons/tasks.png"
              title="Tasks"
              href="/console/tasks"
              primaryLabel="done"
              primaryValue={tasksCompleted}
              totalValue={tasksTotal}
              secondaryText={`${tasksPending} pending remaining`}
              accent="from-blue-500/15 via-neutral-950 to-black"
            />

            <ProgressCard
              iconSrc="/console-icons/bucket-list.png"
              title="Bucket List"
              href="/console/bucket-list"
              primaryLabel="achieved"
              primaryValue={bucketCompleted}
              totalValue={bucketTotal}
              secondaryText={`${Math.max(bucketTotal - bucketCompleted, 0)} goals open`}
              accent="from-cyan-500/15 via-neutral-950 to-black"
            />
          </div>

          {/* Clickable Module Cards */}
          {MODULE_CARD_GROUPS.map((section) => (
            <section key={section.title}>
              <h2 className="mb-3.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                {section.title}
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {section.items.map((item) => (
                  <ModuleCard
                    key={item.key}
                    item={item}
                    value={data[item.key] ?? 0}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
