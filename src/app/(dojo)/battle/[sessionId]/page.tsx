"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useBattleStore } from "@/store/battle-store";
import { TimerBar } from "@/components/battle/TimerBar";
import { BattleResult } from "@/components/battle/BattleResult";
import { Swords, Volume2 } from "lucide-react";
import { speak } from "@/lib/tts";

export default function BattlePage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const router = useRouter();
  const store = useBattleStore();
  const [loading, setLoading] = useState(true);
  const [shooting, setShooting] = useState(false);
  const [exploding, setExploding] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [comboPop, setComboPop] = useState(false);
  const [timeTotal, setTimeTotal] = useState(12);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const timeLeftRef = useRef(0);
  const handleTimeoutRef = useRef<() => Promise<void>>(async () => {});

  // TTS for listening mode
  const speakWord = useCallback((word: string) => {
    speak(word, 0.9);
  }, []);

  // Initialize battle
  useEffect(() => {
    fetch(`/api/battle/${sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.currentQuestion) {
          const tl = data.timeLimit || 12;
          store.setSession(data.sessionId, data.currentQuestion, tl);
          timeLeftRef.current = tl;
          setTimeTotal(tl);
          if (data.currentQuestion.mode === "LISTENING") {
            speakWord(data.currentQuestion.word);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [sessionId]);

  // Timer countdown
  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    store.updateTimeLimit(timeLeftRef.current);
    timerRef.current = setInterval(() => {
      timeLeftRef.current -= 0.1;
      store.updateTimeLimit(Math.max(0, Math.round(timeLeftRef.current * 10) / 10));
      if (timeLeftRef.current <= 0) {
        clearInterval(timerRef.current!);
        handleTimeoutRef.current();
      }
    }, 100);
  }, [sessionId]);

  useEffect(() => {
    if (!loading && store.currentQuestion) {
      timeLeftRef.current = store.timeLimit;
      startTimer();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loading, store.currentQuestion?.wordId]);

  const handleTimeout = async () => {
    if (!store.currentQuestion) return;
    setShaking(true);
    setTimeout(() => setShaking(false), 400);

    const res = await fetch(`/api/battle/${sessionId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wordId: store.currentQuestion.wordId,
        answer: "__TIMEOUT__",
        answerIndex: -1,
        correctIndex: store.currentQuestion.correctIndex,
        timeSpentMs: Math.round(timeTotal * 1000),
      }),
    });
    const data = await res.json();
    store.applyResult(data);

    if (!data.sessionEnded && data.newEnemy) {
      timeLeftRef.current = data.newEnemy.timeLimit || 12;
      setTimeTotal(data.newEnemy.timeLimit || 12);
      setShooting(false);
      if (data.newEnemy.mode === "LISTENING") {
        speakWord(data.newEnemy.word);
      }
      startTimer();
    }
  };

  // Keep ref in sync so the timer interval always calls the latest handleTimeout
  handleTimeoutRef.current = handleTimeout;

  const handleAnswer = async (index: number) => {
    if (!store.currentQuestion || shooting) return;
    const answer = store.currentQuestion.options[index];

    setShooting(true);
    setTimeout(() => {
      setExploding(true);
      setTimeout(() => setExploding(false), 500);
    }, 300);

    const timeSpent = (store.timeLimit - timeLeftRef.current) * 1000;

    const res = await fetch(`/api/battle/${sessionId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wordId: store.currentQuestion.wordId,
        answer,
        answerIndex: index,
        correctIndex: store.currentQuestion.correctIndex,
        timeSpentMs: Math.round(timeSpent),
      }),
    });
    const data = await res.json();
    store.applyResult(data);

    if (data.correct) {
      setComboPop(true);
      setTimeout(() => setComboPop(false), 400);
    } else {
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
    }

    if (!data.sessionEnded && data.newEnemy) {
      timeLeftRef.current = data.newEnemy.timeLimit || 12;
      setTimeTotal(data.newEnemy.timeLimit || 12);
      setShooting(false);
      if (data.newEnemy.mode === "LISTENING") {
        speakWord(data.newEnemy.word);
      }
      startTimer();
    } else {
      setTimeout(() => setShooting(false), 600);
    }

    if (data.sessionEnded) {
      setShooting(false);
    }
  };

  const handleEndSession = async () => {
    await fetch(`/api/battle/${sessionId}/end`, { method: "POST" });
    router.push("/dashboard");
  };

  const handleRestart = () => {
    router.push("/battle");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 text-slate-400">
        <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (store.status !== "IN_PROGRESS") {
    return (
      <BattleResult
        status={store.status}
        enemiesDefeated={store.enemiesDefeated}
        maxCombo={store.maxCombo}
        totalXp={store.totalXp}
        onRestart={handleRestart}
        onLeave={handleEndSession}
      />
    );
  }

  if (!store.currentQuestion) {
    return (
      <div className="flex items-center justify-center h-96 text-slate-400">
        加载题目中...
      </div>
    );
  }

  const q = store.currentQuestion;

  return (
    <div className={`max-w-lg mx-auto ${shaking ? "animate-shake" : ""}`}>
      {/* Header: HP + Combo */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1">
          {Array.from({ length: store.maxHp }).map((_, i) => (
            <span
              key={i}
              className={`text-xl transition-all ${
                i < store.playerHp ? "" : "opacity-20"
              }`}
            >
              ❤️
            </span>
          ))}
        </div>
        <div className="text-slate-400 text-sm">
          击败: {store.enemiesDefeated}
        </div>
        <div className="text-slate-400 text-sm">{store.totalXp} XP</div>
      </div>

      {/* Timer */}
      <TimerBar timeLeft={store.timeLimit} total={timeTotal} />

      {/* Enemy (Word) */}
      <div className={`mt-8 mb-8 ${exploding ? "animate-explosion" : "animate-enemy-slide"}`}>
        <div className="text-center bg-slate-800/80 border-2 border-red-500/30 rounded-2xl p-8 relative overflow-hidden">
          <div className="absolute top-2 left-2 text-xs text-red-400/60">
            👾 Enemy
          </div>
          {q.mode === "LISTENING" ? (
            <>
              <p className="text-sm text-slate-500 mb-3">听发音选择正确释义</p>
              <button
                onClick={() => speakWord(q.word)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600/30 border border-purple-500/50 rounded-xl hover:bg-purple-600/50 transition-all"
              >
                <Volume2 className="w-6 h-6 text-purple-400" />
                <span className="text-white font-semibold">播放发音</span>
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-500 mb-3">
                {q.phonetic && `/${q.phonetic}/`}
              </p>
              <h2 className="text-3xl font-bold text-white mb-2">{q.prompt}</h2>
              <p className="text-slate-400 text-sm">
                选择正确释义消灭敌人
              </p>
            </>
          )}
        </div>
      </div>

      {/* Combo popup */}
      {comboPop && store.combo > 1 && (
        <div className="text-center mb-2 animate-combo">
          <span className="text-yellow-400 font-bold text-lg">
            🔥 {store.combo} Combo!
          </span>
        </div>
      )}

      {/* Options (4 buttons) */}
      <div className="grid grid-cols-2 gap-3">
        {q.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(i)}
            disabled={shooting}
            className={`p-4 rounded-xl text-sm font-medium transition-all border text-left ${
              shooting
                ? i === q.correctIndex
                  ? "bg-green-600/30 border-green-500 text-green-200"
                  : "bg-slate-800/30 border-slate-700 text-slate-500"
                : "bg-slate-800/50 border-slate-600 hover:border-blue-400 hover:bg-slate-700/50 text-white"
            }`}
          >
            <span className="text-slate-500 mr-2">
              {String.fromCharCode(65 + i)}.
            </span>
            {opt}
          </button>
        ))}
      </div>

      {/* Bullet animation */}
      {shooting && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 pointer-events-none animate-bullet">
          <Swords className="w-6 h-6 text-blue-400" />
        </div>
      )}

      {/* Last result feedback */}
      {store.lastResult && !store.lastResult.correct && (
        <div className="mt-4 p-3 bg-red-900/30 border border-red-800 rounded-lg text-center">
          <p className="text-red-400 text-sm">
            回答错误！正确答案是：{store.lastResult.correctAnswer}
          </p>
        </div>
      )}
    </div>
  );
}
