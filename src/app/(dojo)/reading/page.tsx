"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth-store";
import type { ReadingData } from "@/types/index";
import { EXAM_LABELS } from "@/lib/level";

const YEARS = [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016];

export default function ReadingPage() {
  const { activeExamType } = useAuthStore();
  const [passage, setPassage] = useState<ReadingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState(1);
  const [year, setYear] = useState(2024);
  const [answers, setAnswers] = useState<Map<number, number>>(new Map());
  const [submitted, setSubmitted] = useState(false);

  const fetchPassage = async (diff: number, y: number) => {
    setLoading(true);
    setSubmitted(false);
    setAnswers(new Map());
    const res = await fetch(
      `/api/reading?examType=${activeExamType}&difficulty=${diff}&year=${y}`
    );
    const data = await res.json();
    setPassage(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchPassage(difficulty, year);
  }, [activeExamType, difficulty, year]);

  const handleAnswer = (qIdx: number, optIdx: number) => {
    if (submitted) return;
    setAnswers(new Map(answers).set(qIdx, optIdx));
  };

  const handleSubmit = async () => {
    setSubmitted(true);
    const correct = passage?.questions.filter(
      (q, i) => answers.get(i) === q.correctIndex
    ).length ?? 0;
    const total = passage?.questions.length ?? 0;
    if (correct >= total / 2) {
      await fetch("/api/reading/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examType: activeExamType,
          correctCount: correct,
          totalCount: total,
        }),
      });
    }
  };

  const correctCount =
    passage?.questions.filter((q, i) => answers.get(i) === q.correctIndex).length ?? 0;
  const totalQuestions = passage?.questions.length ?? 0;
  const passed = correctCount >= totalQuestions / 2;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">阅读挑战</h1>
          <p className="text-slate-400 text-sm">
            {EXAM_LABELS[activeExamType]} · 考研阅读真题
          </p>
        </div>

        <div className="flex gap-2">
          {[1, 2, 3].map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                difficulty === d
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-400 hover:text-white"
              }`}
            >
              {d === 1 ? "简单" : d === 2 ? "中等" : "困难"}
            </button>
          ))}
        </div>
      </div>

      {/* Year selector */}
      <div className="flex gap-2 flex-wrap">
        {YEARS.map((y) => (
          <button
            key={y}
            onClick={() => setYear(y)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
              year === y
                ? "bg-purple-600 text-white"
                : "bg-slate-700 text-slate-400 hover:text-white"
            }`}
          >
            {y}年
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : passage ? (
        <div className="space-y-6">
          {/* Passage content */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">{passage.title}</h2>
            <div className="text-slate-300 leading-relaxed whitespace-pre-line">
              {passage.content}
            </div>
          </div>

          {/* Questions */}
          {passage.questions.map((q, i) => (
            <div
              key={i}
              className="bg-slate-800/50 border border-slate-700 rounded-xl p-5"
            >
              <p className="text-white font-medium mb-3">
                Q{i + 1}. {q.question}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {q.options.map((opt, j) => {
                  const selected = answers.get(i) === j;
                  const isCorrect = submitted && j === q.correctIndex;
                  const isWrong = submitted && selected && j !== q.correctIndex;

                  return (
                    <button
                      key={j}
                      onClick={() => handleAnswer(i, j)}
                      disabled={submitted}
                      className={`p-3 rounded-lg text-sm text-left transition-all border ${
                        isCorrect
                          ? "bg-green-600/30 border-green-500 text-green-200"
                          : isWrong
                          ? "bg-red-600/30 border-red-500 text-red-200"
                          : selected
                          ? "bg-blue-600/30 border-blue-500 text-white"
                          : "bg-slate-700/50 border-slate-600 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {String.fromCharCode(65 + j)}. {opt}
                    </button>
                  );
                })}
              </div>
              {submitted && answers.get(i) !== q.correctIndex && q.explanation && (
                <div className="mt-3 p-3 bg-amber-900/20 border border-amber-700/50 rounded-lg">
                  <p className="text-amber-400 text-xs font-medium mb-1">解析</p>
                  <p className="text-slate-400 text-sm">{q.explanation}</p>
                </div>
              )}
            </div>
          ))}

          {!submitted ? (
            <button
              onClick={handleSubmit}
              disabled={answers.size < totalQuestions}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white rounded-xl font-semibold transition-all"
            >
              提交答案
            </button>
          ) : (
            <div
              className={`p-6 rounded-xl text-center border ${
                passed
                  ? "bg-green-900/20 border-green-700"
                  : "bg-red-900/20 border-red-700"
              }`}
            >
              <p className={`text-2xl font-bold mb-2 ${passed ? "text-green-400" : "text-red-400"}`}>
                {passed ? "Boss 通关！" : "挑战失败"}
              </p>
              <p className="text-slate-400">
                正确 {correctCount}/{totalQuestions} 题
              </p>
              <button
                onClick={() => fetchPassage(difficulty, year)}
                className="mt-4 px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-all"
              >
                换一篇
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
