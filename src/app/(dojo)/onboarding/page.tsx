"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import type { ExamType } from "@/types/index";
import { GraduationCap, Globe } from "lucide-react";

export default function OnboardingPage() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { setActiveExamType, setUser } = useAuthStore();

  const handleSelect = async (examType: ExamType) => {
    setLoading(true);
    setActiveExamType(examType);

    await fetch("/api/user/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examType }),
    });

    // Refresh user data
    const res = await fetch("/api/user/progress");
    const data = await res.json();
    if (data.id) {
      setUser({
        id: data.id,
        phone: data.phone,
        hasOnboarded: true,
        progress: data.progress,
      });
    }

    router.replace("/dashboard");
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-900 to-slate-800 p-6">
      <div className="w-full max-w-md text-center">
        <h1 className="text-3xl font-bold text-white mb-2">选择学习方向</h1>
        <p className="text-slate-400 mb-8">您的学习进度将独立追踪，后续可在学习过程中切换</p>

        <div className="grid gap-4">
          <button
            onClick={() => handleSelect("KAOYAN")}
            disabled={loading}
            className="p-6 bg-slate-800/70 border border-slate-600 hover:border-blue-500 rounded-xl text-left transition-all hover:bg-slate-700/70 group"
          >
            <div className="flex items-center gap-3 mb-2">
              <GraduationCap className="w-6 h-6 text-blue-400" />
              <span className="text-xl font-bold text-white">考研英语</span>
            </div>
            <p className="text-slate-400 text-sm">
              考研大纲词汇约 5500 词，侧重阅读、翻译与写作能力
            </p>
          </button>

          <button
            onClick={() => handleSelect("IELTS")}
            disabled={loading}
            className="p-6 bg-slate-800/70 border border-slate-600 hover:border-purple-500 rounded-xl text-left transition-all hover:bg-slate-700/70 group"
          >
            <div className="flex items-center gap-3 mb-2">
              <Globe className="w-6 h-6 text-purple-400" />
              <span className="text-xl font-bold text-white">雅思英语</span>
            </div>
            <p className="text-slate-400 text-sm">
              雅思词汇约 8000 词，涵盖听、说、读、写四项综合能力
            </p>
          </button>
        </div>
      </div>
    </main>
  );
}
