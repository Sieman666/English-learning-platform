"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuthStore } from "@/store/auth-store";
import { WordCard } from "@/components/study/WordCard";
import type { WordInfo } from "@/types/index";
import { EXAM_LABELS } from "@/lib/level";

type TabId = "review" | "all" | "mastered";

interface TabData {
  words: WordInfo[];
  total: number;
}

export default function StudyPage() {
  const { activeExamType } = useAuthStore();
  const [tab, setTab] = useState<TabId>("review");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<TabData>({ words: [], total: 0 });
  // Cache totals per tab so counts stay correct when switching tabs
  const [totals, setTotals] = useState<Record<TabId, number | null>>({
    review: null,
    all: null,
    mastered: null,
  });

  const pageSize = 20;

  const fetchTab = useCallback(async (t: TabId, p: number) => {
    let endpoint: string;
    switch (t) {
      case "review":
        endpoint = `/api/words/review?examType=${activeExamType}&page=${p}&pageSize=${pageSize}`;
        break;
      case "mastered":
        endpoint = `/api/words/mastered?examType=${activeExamType}&page=${p}&pageSize=${pageSize}`;
        break;
      default:
        endpoint = `/api/words?examType=${activeExamType}&page=${p}&pageSize=${pageSize}`;
    }
    const res = await fetch(endpoint);
    const json = await res.json();
    const result = { words: json.words || [], total: json.total || 0 };
    setData(result);
    setTotals((prev) => ({ ...prev, [t]: json.total ?? 0 }));
  }, [activeExamType]);

  useEffect(() => {
    setPage(0);
    fetchTab(tab, 0);
  }, [activeExamType, tab, fetchTab]);

  useEffect(() => {
    if (page > 0) {
      fetchTab(tab, page);
    }
  }, [page]);

  // Load all totals on mount
  useEffect(() => {
    const loadTotals = async () => {
      for (const t of (["review", "all", "mastered"] as TabId[])) {
        let endpoint: string;
        switch (t) {
          case "review":
            endpoint = `/api/words/review?examType=${activeExamType}&page=0&pageSize=1`;
            break;
          case "mastered":
            endpoint = `/api/words/mastered?examType=${activeExamType}&page=0&pageSize=1`;
            break;
          default:
            endpoint = `/api/words?examType=${activeExamType}&page=0&pageSize=1`;
        }
        try {
          const res = await fetch(endpoint);
          const json = await res.json();
          setTotals((prev) => ({ ...prev, [t]: json.total ?? 0 }));
        } catch {}
      }
    };
    loadTotals();
  }, [activeExamType]);

  const handleMark = async (wordId: string, correct: boolean) => {
    await fetch(`/api/words/${wordId}/mark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correct }),
    });

    if (correct) {
      // "掌握" — remove from current list
      setData((prev) => ({
        words: prev.words.filter((w) => w.id !== wordId),
        total: prev.total - 1,
      }));
      setTotals((prev) => ({
        ...prev,
        [tab]: (prev[tab] ?? 1) - 1,
        mastered: (prev.mastered ?? 0) + 1,
      }));
    } else if (tab === "all") {
      // "不熟" in 全部词库 — moves to review, remove from fresh list
      setData((prev) => ({
        words: prev.words.filter((w) => w.id !== wordId),
        total: prev.total - 1,
      }));
      setTotals((prev) => ({
        ...prev,
        all: (prev.all ?? 1) - 1,
        review: (prev.review ?? 0) + 1,
      }));
    }
    // "不熟" in 待复习 — keep visible
  };

  const handleForget = async (wordId: string) => {
    await fetch(`/api/words/${wordId}/forget`, { method: "POST" });
    setData((prev) => ({
      words: prev.words.filter((w) => w.id !== wordId),
      total: prev.total - 1,
    }));
    setTotals((prev) => ({
      ...prev,
      mastered: (prev.mastered ?? 1) - 1,
      review: (prev.review ?? 0) + 1,
    }));
  };

  const totalPages = Math.max(1, Math.ceil(data.total / pageSize));

  const tabConfig: { id: TabId; label: string; emptyTitle: string; emptyDesc: string }[] = [
    {
      id: "review",
      label: "待复习",
      emptyTitle: "暂无待复习单词",
      emptyDesc: "去对战模式练习，或在全部词库中标记不熟的单词吧！",
    },
    {
      id: "all",
      label: "全部词库",
      emptyTitle: "词库为空",
      emptyDesc: "请先进行种子数据导入，或所有单词已分配至待复习/已掌握",
    },
    {
      id: "mastered",
      label: "已掌握",
      emptyTitle: "暂无已掌握单词",
      emptyDesc: "在对战或学习中标记「掌握」的单词会出现在这里",
    },
  ];

  const currentConfig = tabConfig.find((t) => t.id === tab)!;

  const formatCount = (count: number | null) => count === null ? "..." : count;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">单词学习</h1>
        <p className="text-slate-400 text-sm mt-1">
          {EXAM_LABELS[activeExamType]} · 间隔复习
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {tabConfig.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t.id
                ? "bg-blue-600 text-white"
                : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            {t.label} ({formatCount(totals[t.id])})
          </button>
        ))}
      </div>

      {/* Word list */}
      <div className="space-y-3">
        {data.words.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <p className="text-lg mb-2">{currentConfig.emptyTitle}</p>
            <p className="text-sm">{currentConfig.emptyDesc}</p>
          </div>
        ) : (
          data.words.map((word) => (
            <WordCard
              key={word.id}
              word={word}
              onMark={handleMark}
              onForget={handleForget}
              showActions={true}
              mode={tab === "mastered" ? "mastered" : "study"}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {data.total > pageSize && (
        <div className="flex justify-center gap-3 pt-4">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 text-slate-300 rounded-lg text-sm transition-all"
          >
            上一页
          </button>
          <span className="px-4 py-2 text-slate-400 text-sm">
            第 {page + 1} / {totalPages} 页 (共 {data.total} 词)
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page + 1 >= totalPages}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 text-slate-300 rounded-lg text-sm transition-all"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}
