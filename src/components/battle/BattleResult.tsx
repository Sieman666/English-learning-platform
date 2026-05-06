"use client";

import { Trophy, Frown, RotateCcw, Home } from "lucide-react";

interface Props {
  status: string;
  enemiesDefeated: number;
  maxCombo: number;
  totalXp: number;
  onRestart: () => void;
  onLeave: () => void;
}

export function BattleResult({
  status,
  enemiesDefeated,
  maxCombo,
  totalXp,
  onRestart,
  onLeave,
}: Props) {
  const won = status === "WON";

  return (
    <div className="max-w-sm mx-auto mt-16">
      <div
        className={`text-center p-8 rounded-2xl border ${
          won
            ? "bg-green-900/20 border-green-700"
            : "bg-red-900/20 border-red-700"
        }`}
      >
        <div className="text-6xl mb-4">
          {won ? <Trophy className="w-16 h-16 mx-auto text-yellow-400" /> : <Frown className="w-16 h-16 mx-auto text-red-400" />}
        </div>

        <h2 className={`text-2xl font-bold mb-2 ${won ? "text-green-400" : "text-red-400"}`}>
          {won ? "战斗胜利！" : "战斗失败"}
        </h2>

        <div className="grid grid-cols-3 gap-4 my-6">
          <div>
            <p className="text-2xl font-bold text-white">{enemiesDefeated}</p>
            <p className="text-xs text-slate-400">击败敌人</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-yellow-400">{maxCombo}</p>
            <p className="text-xs text-slate-400">最大连击</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-blue-400">+{totalXp}</p>
            <p className="text-xs text-slate-400">获得XP</p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold transition-all"
          >
            <RotateCcw className="w-4 h-4" /> 再来一局
          </button>
          <button
            onClick={onLeave}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-all"
          >
            <Home className="w-4 h-4" /> 返回
          </button>
        </div>
      </div>
    </div>
  );
}
