"use client";

import { useEffect, Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppHeader } from "@/components/layout/AppHeader";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAuthStore } from "@/store/auth-store";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Swords, BookOpen, FileText, PenLine, LayoutDashboard, Trophy } from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "仪表盘", icon: LayoutDashboard },
  { href: "/study", label: "单词学习", icon: BookOpen },
  { href: "/battle", label: "词汇对战", icon: Swords },
  { href: "/reading", label: "阅读挑战", icon: FileText },
  { href: "/writing", label: "写作批改", icon: PenLine },
  { href: "/leaderboard", label: "排行榜", icon: Trophy },
];

function DojoContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { setUser } = useAuthStore();

  useEffect(() => {
    fetch("/api/user/progress")
      .then((r) => r.json())
      .then((data) => {
        if (data.id) {
          setUser({
            id: data.id,
            phone: data.phone,
            hasOnboarded: true,
            role: data.role,
            progress: data.progress,
          });
        } else {
          setUser(null); // Session expired — redirect to login
        }
      })
      .catch(() => {
        setUser(null); // Network error — redirect to login
      });
  }, [setUser]);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <AppHeader />
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (desktop) */}
        <nav className="hidden md:flex w-56 bg-slate-800/50 border-r border-slate-700 flex-col p-3 gap-1 shrink-0">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? "bg-blue-600/20 text-blue-400 border border-blue-600/30"
                    : "text-slate-400 hover:text-white hover:bg-slate-700/50"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Main content */}
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <ErrorBoundary>
            <Suspense fallback={
              <div className="flex items-center justify-center h-64 text-slate-400">
                <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
              </div>
            }>
              {children}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Bottom nav (mobile) */}
      <nav className="md:hidden flex bg-slate-800 border-t border-slate-700 shrink-0">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center py-2 text-xs transition-all ${
                active ? "text-blue-400" : "text-slate-500"
              }`}
            >
              <item.icon className="w-5 h-5 mb-0.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function DojoLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <DojoContent>{children}</DojoContent>
    </AuthGuard>
  );
}
