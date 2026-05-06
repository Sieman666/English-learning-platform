"use client";

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { EXAM_LABELS } from "@/lib/level";
import type { ExamType } from "@/types/index";
import { LogOut, BookOpen, Shield } from "lucide-react";

export function AppHeader() {
  const { user, activeExamType, setActiveExamType, setUser } = useAuthStore();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.replace("/login");
  };

  const toggleExamType = () => {
    const newType: ExamType = activeExamType === "KAOYAN" ? "IELTS" : "KAOYAN";
    setActiveExamType(newType);
  };

  return (
    <header className="h-14 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        <BookOpen className="w-5 h-5 text-blue-400" />
        <span className="font-semibold text-white hidden sm:inline">英语对战</span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleExamType}
          className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
        >
          {EXAM_LABELS[activeExamType]}
        </button>

        <span className="text-slate-400 text-sm hidden sm:inline">
          {user?.phone?.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2")}
        </span>

        {user?.role === "ADMIN" && (
          <button
            onClick={() => router.push("/admin")}
            className="p-2 text-amber-400 hover:text-amber-300 transition-colors"
            title="管理员控制台"
          >
            <Shield className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={handleLogout}
          className="p-2 text-slate-400 hover:text-red-400 transition-colors"
          title="退出登录"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
