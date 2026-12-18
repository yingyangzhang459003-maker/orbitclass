"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MonitorPlay,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { CLOUD_EARLY_ACCESS_URL, GITHUB_REPO_URL } from "@/lib/edition";
import type { AuthUser } from "@/lib/client-api";

const NAV_ITEMS = [
  { href: "/today", label: "Study Hall", icon: LayoutDashboard },
  { href: "/today?mode=display", label: "Live Display", icon: MonitorPlay },
  { href: "/students", label: "Students", icon: Users },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/exams", label: "Quizzes", icon: ClipboardList },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({
  user,
  title,
  subtitle,
  actions,
  children,
}: {
  user: AuthUser;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F0EFEA] text-[#1E2A24]">
      <header className="sticky top-0 z-30 border-b border-[#E3DFD4] bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/today" className="flex items-center gap-2.5 shrink-0">
              <span className="h-9 w-9 rounded-xl bg-[#22392F] text-[#F3CD5B] flex items-center justify-center font-black text-base shadow-sm">
                OC
              </span>
              <div className="leading-tight">
                <div className="font-bold text-sm tracking-tight text-[#1E2A24]">
                  OrbitClass
                </div>
                <div className="text-[11px] text-[#5A6961] truncate max-w-[180px]">
                  {user.institution?.name || "Learning Center"}
                </div>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/today?mode=display"
                    ? false
                    : pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      active
                        ? "bg-[#22392F] text-white"
                        : "text-[#495850] hover:bg-[#F3F1EA] hover:text-[#1E2A24]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={CLOUD_EARLY_ACCESS_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FFF6D6] text-[#7D560A] border border-[#F1D583] hover:bg-[#FEEBB0] transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              OrbitClass Cloud
            </a>
            <div className="hidden sm:flex flex-col items-end leading-tight text-xs">
              <span className="font-semibold text-[#1E2A24]">{user.name}</span>
              <span className="text-[11px] text-[#6A7870] uppercase tracking-wider">
                {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5A6961] hover:bg-[#F3F1EA] hover:text-[#1E2A24] transition"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {user.mustChangePassword && (
        <div className="bg-[#FFF4D6] border-b border-[#EED286] text-[#6E4906]">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Security reminder:</strong> You are signed in with a seeded demo password.
              Please update your password before exposing OrbitClass on a network.
            </span>
            <Link
              href="/password"
              className="font-semibold underline underline-offset-2 hover:text-[#442C02]"
            >
              Change password now →
            </Link>
          </div>
        </div>
      )}

      <main className="flex-1 mx-auto w-full max-w-[1360px] px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E2A24]">{title}</h1>
            {subtitle && <p className="text-sm text-[#5A6961] mt-1">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </main>

      {/* AGPL-3.0 Section 13 source link notice */}
      <footer className="border-t border-[#E3DFD4] bg-white/70 mt-10">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64736B]">
          <div>
            <strong>OrbitClass Community Edition</strong> · Open-Source After-School Classroom OS
            · Licensed under{" "}
            <a
              href={`${GITHUB_REPO_URL}/blob/main/LICENSE`}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#1E2A24]"
            >
              AGPL-3.0
            </a>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#22392F] underline hover:opacity-80"
            >
              Source Code on GitHub
            </a>
            <a
              href={CLOUD_EARLY_ACCESS_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#1E2A24]"
            >
              Cloud Edition &amp; Holiday Packs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
