"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LogOut, Menu, Terminal, X } from "lucide-react";
import { getStoredUser, logoutSession } from "@/lib/auth/authClient";
import {
  CONSOLE_NAV_GROUPS,
  getActiveNavItem,
} from "../constants/navigation";
import ConsoleIcon from "./ConsoleIcon";

function SidebarContent({ pathname, onNavigate, onLogout, userEmail }) {
  return (
    <div className="flex h-full flex-col bg-black">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-800/80 px-5">
        <Link
          href="/console"
          onClick={onNavigate}
          className="flex items-center gap-3 min-w-0"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900/70 p-1">
            <ConsoleIcon
              src="/console-icons/console.png"
              alt="Console"
              className="h-8 w-8"
            />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-base font-bold tracking-tight text-white">
              Console
            </p>
            <p className="truncate font-mono text-xs text-neutral-500">
              Private Vault
            </p>
          </div>
        </Link>

        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="rounded-lg border border-neutral-800 p-1.5 text-neutral-400 hover:text-white lg:hidden transition"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {CONSOLE_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/console"
                    ? pathname === "/console"
                    : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition ${
                        active
                          ? "bg-neutral-900 text-yellow-400 border border-neutral-800"
                          : "border border-transparent text-neutral-300 hover:bg-neutral-900/50 hover:text-white"
                      }`}
                    >
                      <ConsoleIcon
                        src={item.iconSrc}
                        alt={item.label}
                        fallbackIcon={Icon}
                        lightBackdrop={item.lightBackdrop}
                        className={`h-6 w-6 shrink-0 transition ${
                          !item.iconSrc
                            ? active
                              ? "text-yellow-400"
                              : "text-neutral-500 group-hover:text-neutral-200"
                            : "group-hover:scale-105"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="shrink-0 space-y-2 border-t border-neutral-800/80 p-3">
        {userEmail && (
          <div className="rounded-xl border border-neutral-900 bg-neutral-950 px-3.5 py-2.5">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Signed in as
            </p>
            <p className="truncate font-mono text-[13px] text-neutral-200">
              {userEmail}
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-[13px] font-medium text-neutral-300 hover:border-neutral-700 hover:text-white transition"
          >
            <ExternalLink className="h-4 w-4" />
            Site
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-[13px] font-medium text-neutral-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 transition"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ConsoleShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    const user = getStoredUser("console");
    if (user?.email) {
      queueMicrotask(() => setUserEmail(user.email));
    }
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const activeItem = getActiveNavItem(pathname);

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logoutSession("console");
    router.push("/terminal");
  };

  return (
    <div className="flex min-h-screen bg-black text-neutral-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[272px] shrink-0 border-r border-neutral-800/80 lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent
          pathname={pathname}
          onLogout={handleLogout}
          userEmail={userEmail}
        />
      </aside>

      {/* Mobile Drawer Backdrop */}
      <div
        onClick={() => setDrawerOpen(false)}
        className={`fixed inset-0 z-40 bg-black/75 backdrop-blur-sm transition-opacity lg:hidden ${
          drawerOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] border-r border-neutral-800/80 bg-black transition-transform duration-300 lg:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarContent
          pathname={pathname}
          onNavigate={() => setDrawerOpen(false)}
          onLogout={handleLogout}
          userEmail={userEmail}
        />
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-neutral-950/60">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-neutral-800/80 bg-black/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-yellow-400/50 hover:text-yellow-400 lg:hidden transition"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3 min-w-0">
              {activeItem.iconSrc && (
                <ConsoleIcon
                  src={activeItem.iconSrc}
                  alt={activeItem.label}
                  lightBackdrop={activeItem.lightBackdrop}
                  className="h-7 w-7 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-white">
                  {activeItem.label}
                </p>
                <p className="hidden font-mono text-xs text-neutral-500 sm:block">
                  /console{activeItem.href === "/console" ? "" : activeItem.href.replace("/console", "")}
                </p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/terminal"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2 text-[13px] font-medium text-neutral-300 hover:border-yellow-400/50 hover:text-yellow-400 transition"
            >
              <Terminal className="h-4 w-4" />
              <span className="hidden sm:inline">Terminal</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2 text-[13px] font-medium text-neutral-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 transition"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
