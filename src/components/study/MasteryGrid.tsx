"use client";

import { useEffect, useState } from "react";
import type { ExamType, WordInfo } from "@/types/index";

interface Props {
  examType: ExamType;
}

export function MasteryGrid({ examType }: Props) {
  const [words, setWords] = useState<WordInfo[]>([]);

  useEffect(() => {
    fetch(`/api/words/review?examType=${examType}`)
      .then((r) => r.json())
      .then((data) => setWords(data.words || []))
      .catch(() => {});
  }, [examType]);

  if (words.length === 0) return null;

  return (
    <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-5">
      <h3 className="text-white font-semibold mb-3">待复习单词</h3>
      <div className="flex flex-wrap gap-2">
        {words.slice(0, 30).map((w) => {
          const mastery = w.mastery?.masteryLevel ?? 0;
          return (
            <span
              key={w.id}
              className={`px-2 py-1 rounded text-xs font-medium ${
                mastery >= 0.8
                  ? "bg-green-900/30 text-green-400 border border-green-800"
                  : mastery >= 0.4
                  ? "bg-yellow-900/30 text-yellow-400 border border-yellow-800"
                  : "bg-red-900/30 text-red-400 border border-red-800"
              }`}
              title={`${w.word}: ${w.meaning}`}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
}
