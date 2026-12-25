"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LogOut, Menu, Terminal, X } from "lucide-react";
import { logoutSession } from "@/lib/auth/authClient";
import {
  CONSOLE_NAV_GROUPS,
  getActiveNavItem,
} from "../constants/navigation";
import ConsoleIcon from "./ConsoleIcon";

function SidebarContent({ pathname, onNavigate }) {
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
      <nav className="console-scroll flex-1 space-y-6 overflow-y-auto px-3 py-5">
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
    </div>
  );
}

export default function ConsoleShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const mainScrollRef = useRef(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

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
    <div className="flex h-dvh w-full overflow-hidden bg-black text-neutral-100">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[272px] lg:border-r lg:border-neutral-800/80 lg:bg-black">
        <SidebarContent pathname={pathname} />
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
        />
      </aside>

      {/* Right Column (Fixed Navbar + Scrollable Center Content) */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden bg-neutral-950/60 lg:pl-[272px]">
        {/* Fixed Top Navbar */}
        <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-neutral-800/80 bg-black/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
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
              href="/"
              title="Open site"
              aria-label="Open site"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-[13px] font-medium text-neutral-300 hover:border-yellow-400/50 hover:text-yellow-400 sm:px-3.5 transition"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Site</span>
            </Link>
            <Link
              href="/terminal"
              title="Open terminal"
              aria-label="Open terminal"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-[13px] font-medium text-neutral-300 hover:border-yellow-400/50 hover:text-yellow-400 sm:px-3.5 transition"
            >
              <Terminal className="h-4 w-4" />
              <span className="hidden sm:inline">Terminal</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-[13px] font-medium text-neutral-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 sm:px-3.5 transition"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Scrollable Center Content Only */}
        <main
          ref={mainScrollRef}
          className="console-scroll flex-1 overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
