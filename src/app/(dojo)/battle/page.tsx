"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import type { ExamType, BattleMode } from "@/types/index";
import { EXAM_LABELS, MODE_LABELS } from "@/lib/battle/scoring";
import { Swords, ArrowLeftRight, Ear } from "lucide-react";

export default function BattleEntryPage() {
  const { activeExamType } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleStart = async (mode: BattleMode) => {
    setLoading(true);
    const res = await fetch("/api/battle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examType: activeExamType, mode }),
    });
    const data = await res.json();
    if (data.sessionId) {
      router.push(`/battle/${data.sessionId}`);
    } else {
      alert(data.error || "创建对战失败");
    }
    setLoading(false);
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">词汇对战</h1>
        <p className="text-slate-400 text-sm mt-1">
          {EXAM_LABELS[activeExamType]} · 选择模式开始挑战
        </p>
      </div>

      <div className="grid gap-4">
        <button
          onClick={() => handleStart("EN_TO_CN")}
          disabled={loading}
          className="p-6 bg-slate-800/50 border border-slate-700 hover:border-blue-500 rounded-xl text-left transition-all group"
        >
          <div className="flex items-center gap-3 mb-2">
            <ArrowLeftRight className="w-6 h-6 text-blue-400" />
            <span className="text-lg font-bold text-white">英译中</span>
          </div>
          <p className="text-slate-400 text-sm">
            看英文单词，选择正确的中文释义。单词将从上方下落，选对即可消灭！
          </p>
        </button>

        <button
          onClick={() => handleStart("CN_TO_EN")}
          disabled={loading}
          className="p-6 bg-slate-800/50 border border-slate-700 hover:border-green-500 rounded-xl text-left transition-all group"
        >
          <div className="flex items-center gap-3 mb-2">
            <ArrowLeftRight className="w-6 h-6 text-green-400 rotate-180" />
            <span className="text-lg font-bold text-white">中译英</span>
          </div>
          <p className="text-slate-400 text-sm">
            看中文释义，选择正确的英文单词。考验你的词汇拼写辨识能力！
          </p>
        </button>

        <button
          onClick={() => handleStart("LISTENING")}
          disabled={loading}
          className="p-6 bg-slate-800/50 border border-slate-700 hover:border-purple-500 rounded-xl text-left transition-all group"
        >
          <div className="flex items-center gap-3 mb-2">
            <Ear className="w-6 h-6 text-purple-400" />
            <span className="text-lg font-bold text-white">听音选义</span>
          </div>
          <p className="text-slate-400 text-sm">
            听单词发音，选择正确的中文释义。雅思必备的听力训练模式！
          </p>
        </button>
      </div>

      {loading && (
        <p className="text-center text-slate-400 animate-pulse">正在生成对战...</p>
      )}
    </div>
  );
}
