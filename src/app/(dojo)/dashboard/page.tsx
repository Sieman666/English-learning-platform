"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { StreakCard } from "@/components/dashboard/StreakCard";
import { MasteryGrid } from "@/components/study/MasteryGrid";
import type { ProgressInfo, ExamType } from "@/types/index";
import { EXAM_LABELS } from "@/lib/level";
import { Swords, FileText, Trophy } from "lucide-react";

export default function DashboardPage() {
  const { user, activeExamType, setUser, setActiveExamType } = useAuthStore();
  const [refreshKey, setRefreshKey] = useState(0);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/user/progress")
      .then((r) => r.json())
      .then((data) => {
        if (data.id) {
          setUser({
            id: data.id,
            phone: data.phone,
            hasOnboarded: true,
            progress: data.progress,
          });
        }
      })
      .catch(() => {});
  }, [setUser, refreshKey]);

  const currentProgress = user?.progress?.find(
    (p) => p.examType === activeExamType
  );

  const otherExamType: ExamType = activeExamType === "KAOYAN" ? "IELTS" : "KAOYAN";
  const otherProgress = user?.progress?.find((p) => p.examType === otherExamType);

  if (!currentProgress) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        加载中...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">仪表盘</h1>
        <button
          onClick={() => {
            setActiveExamType(otherExamType);
          }}
          className="px-3 py-1.5 rounded-lg text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 transition-all border border-slate-600"
        >
          切换到 {EXAM_LABELS[otherExamType]}
        </button>
      </div>

      {/* Level display */}
      <div className="bg-gradient-to-r from-blue-900/40 to-purple-900/40 border border-slate-700 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm mb-1">
              {EXAM_LABELS[activeExamType]} · Lv.{currentProgress.level}
            </p>
            <h2 className="text-3xl font-bold text-white">
              {currentProgress.levelTitle}
            </h2>
          </div>
          <div className="text-right">
            <p className="text-slate-400 text-sm">总经验值</p>
            <p className="text-2xl font-bold text-blue-400">{currentProgress.xp} XP</p>
          </div>
        </div>

        {/* XP progress bar */}
        <div className="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
            style={{
              width: `${Math.min(100, (currentProgress.xp / currentProgress.nextLevelXp) * 100)}%`,
            }}
          />
        </div>
        <p className="text-slate-500 text-xs mt-1">
          {currentProgress.nextLevelXp > currentProgress.xp
            ? `距离下一级还需 ${currentProgress.nextLevelXp - currentProgress.xp} XP`
            : currentProgress.level >= 7
            ? "已达最高等级"
            : "已满足XP要求，还需更多掌握单词或Boss通关"}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatsCard label="掌握单词" value={currentProgress.wordsMastered} />
        <StatsCard label="对战次数" value={currentProgress.totalBattles} />
        <StatsCard label="通关次数" value={currentProgress.totalWins} />
        <StatsCard label="最佳连击" value={currentProgress.bestCombo} />
        <StatsCard label="Boss通关" value={currentProgress.bossCleared} />
      </div>

      {/* Streak */}
      <StreakCard
        currentStreak={currentProgress.currentStreak}
        longestStreak={currentProgress.longestStreak}
        lastActiveDate={currentProgress.lastActiveDate}
      />

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => router.push("/battle")}
          className="flex items-center gap-3 p-4 bg-blue-600/20 border border-blue-600/30 rounded-xl hover:bg-blue-600/30 transition-all"
        >
          <Swords className="w-8 h-8 text-blue-400" />
          <div className="text-left">
            <p className="text-white font-semibold">开始对战</p>
            <p className="text-slate-400 text-sm">词汇对战挑战</p>
          </div>
        </button>
        <button
          onClick={() => router.push("/reading")}
          className="flex items-center gap-3 p-4 bg-purple-600/20 border border-purple-600/30 rounded-xl hover:bg-purple-600/30 transition-all"
        >
          <FileText className="w-8 h-8 text-purple-400" />
          <div className="text-left">
            <p className="text-white font-semibold">阅读挑战</p>
            <p className="text-slate-400 text-sm">阅读理解 Boss 关</p>
          </div>
        </button>
        <button
          onClick={() => router.push("/leaderboard")}
          className="flex items-center gap-3 p-4 bg-amber-600/20 border border-amber-600/30 rounded-xl hover:bg-amber-600/30 transition-all"
        >
          <Trophy className="w-8 h-8 text-amber-400" />
          <div className="text-left">
            <p className="text-white font-semibold">排行榜</p>
            <p className="text-slate-400 text-sm">{EXAM_LABELS[activeExamType]}排名</p>
          </div>
        </button>
      </div>

      {/* Mastery grid */}
      {currentProgress.wordsMastered > 0 && (
        <MasteryGrid examType={activeExamType} />
      )}
    </div>
  );
}
