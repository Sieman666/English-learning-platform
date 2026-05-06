"use client";

import { Flame } from "lucide-react";

interface StreakCardProps {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

export function StreakCard({ currentStreak, longestStreak }: StreakCardProps) {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-gradient-to-r from-orange-900/30 to-red-900/30 border border-orange-700/30 rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${currentStreak > 0 ? "bg-orange-500/20" : "bg-slate-700/30"}`}>
            <Flame
              className={`w-6 h-6 ${currentStreak > 0 ? "text-orange-400" : "text-slate-500"}`}
            />
          </div>
          <div>
            <p className="text-white font-bold text-lg">{currentStreak} 天</p>
            <p className="text-slate-400 text-xs">连续打卡</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-slate-400 text-xs">最长记录</p>
          <p className="text-orange-400 font-semibold">{longestStreak} 天</p>
        </div>
      </div>
      {currentStreak >= 7 && (
        <div className="mt-3 pt-3 border-t border-orange-700/20">
          <p className="text-orange-400 text-xs">
            🔥 连续7天+，享 XP 加成!
          </p>
        </div>
      )}
    </div>
  );
}
