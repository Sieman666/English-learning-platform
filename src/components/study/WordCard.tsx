"use client";

import { useState } from "react";
import type { WordInfo } from "@/types/index";
import { Volume2, Check, X, RotateCcw } from "lucide-react";
import { speak } from "@/lib/tts";

interface Props {
  word: WordInfo;
  onMark: (wordId: string, correct: boolean) => void;
  onForget?: (wordId: string) => void;
  showActions?: boolean;
  mode?: "study" | "mastered";
}

export function WordCard({ word, onMark, onForget, showActions = true, mode = "study" }: Props) {
  const [flipped, setFlipped] = useState(false);

  const handleSpeak = () => {
    speak(word.word, 0.8);
  };

  return (
    <div
      onClick={() => setFlipped(!flipped)}
      className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 cursor-pointer hover:border-slate-500 transition-all"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl font-bold text-white">{word.word}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSpeak();
            }}
            className="p-1 text-slate-400 hover:text-blue-400 transition-colors"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
        {word.mastery && (
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              word.mastery.masteryLevel >= 0.8
                ? "bg-green-900/50 text-green-400"
                : word.mastery.masteryLevel >= 0.4
                ? "bg-yellow-900/50 text-yellow-400"
                : "bg-red-900/50 text-red-400"
            }`}
          >
            {Math.round(word.mastery.masteryLevel * 100)}%
          </span>
        )}
      </div>

      {word.phonetic && (
        <p className="text-slate-500 text-sm mb-2">{word.phonetic}</p>
      )}

      {flipped ? (
        <div className="mt-3 pt-3 border-t border-slate-700">
          <p className="text-slate-300">{word.meaning}</p>
          {word.example && (
            <p className="text-slate-500 text-sm mt-2 italic">{word.example}</p>
          )}
          {showActions && mode === "study" && (
            <div className="flex gap-2 mt-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMark(word.id, true);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-green-600/20 text-green-400 rounded-lg text-sm hover:bg-green-600/30 transition-all"
              >
                <Check className="w-3 h-3" /> 掌握
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMark(word.id, false);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-red-600/20 text-red-400 rounded-lg text-sm hover:bg-red-600/30 transition-all"
              >
                <X className="w-3 h-3" /> 不熟
              </button>
            </div>
          )}
          {mode === "mastered" && onForget && (
            <div className="flex gap-2 mt-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onForget(word.id);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-amber-600/20 text-amber-400 rounded-lg text-sm hover:bg-amber-600/30 transition-all"
              >
                <RotateCcw className="w-3 h-3" /> 遗忘了
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-slate-500 text-sm">点击翻转查看释义</p>
      )}
    </div>
  );
}
