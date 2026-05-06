"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth-store";
import { EXAM_LABELS } from "@/lib/level";
import { Trophy, Medal } from "lucide-react";

interface LeaderEntry {
  rank: number;
  phone: string;
  xp: number;
  level: number;
  wordsMastered: number;
  totalBattles: number;
  bestCombo: number;
}

export default function LeaderboardPage() {
  const { activeExamType } = useAuthStore();
  const [entries, setEntries] = useState<LeaderEntry[]>([]);

  useEffect(() => {
    fetch(`/api/leaderboard?examType=${activeExamType}`)
      .then((r) => r.json())
      .then((data) => setEntries(data.entries || []))
      .catch(() => {});
  }, [activeExamType]);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-slate-300" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="text-slate-500 w-5 text-center">{rank}</span>;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">排行榜</h1>
        <p className="text-slate-400 text-sm mt-1">
          {EXAM_LABELS[activeExamType]} · XP 排行
        </p>
      </div>

      <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
        {entries.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            暂无数据，快去对战获取 XP 吧！
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 text-sm">
                <th className="py-3 px-4 text-left w-12">#</th>
                <th className="py-3 px-4 text-left">用户</th>
                <th className="py-3 px-4 text-right">XP</th>
                <th className="py-3 px-4 text-right">等级</th>
                <th className="py-3 px-4 text-right hidden md:table-cell">掌握词</th>
                <th className="py-3 px-4 text-right hidden md:table-cell">连击</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr
                  key={entry.rank}
                  className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors"
                >
                  <td className="py-3 px-4">{getRankIcon(entry.rank)}</td>
                  <td className="py-3 px-4 text-white text-sm">{entry.phone}</td>
                  <td className="py-3 px-4 text-right text-blue-400 font-semibold">
                    {entry.xp}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-300 text-sm">
                    Lv.{entry.level}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400 text-sm hidden md:table-cell">
                    {entry.wordsMastered}
                  </td>
                  <td className="py-3 px-4 text-right text-yellow-400 text-sm hidden md:table-cell">
                    {entry.bestCombo}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
