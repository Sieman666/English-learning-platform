import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { BattleMode } from "@/types/index";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { sessionId } = await params;
  const battleSession = await prisma.battleSession.findUnique({
    where: { id: sessionId },
  });

  if (!battleSession || battleSession.userId !== session.userId) {
    return NextResponse.json({ error: "会话不存在" }, { status: 404 });
  }

  if (battleSession.status !== "IN_PROGRESS") {
    return NextResponse.json({
      sessionId: battleSession.id,
      status: battleSession.status,
      playerHp: battleSession.playerHp,
      maxHp: 5,
      combo: battleSession.combo,
      maxCombo: battleSession.maxCombo,
      enemiesDefeated: battleSession.enemiesDefeated,
      totalXp: battleSession.totalXp,
      currentQuestion: null,
      timeLimit: 0,
      sessionEnded: true,
    });
  }

  // Reconstruct current question from last used word
  const usedIds: string[] = JSON.parse(battleSession.usedWordIds);
  const lastWordId = usedIds[usedIds.length - 1];
  let question = null;
  let timeLimit = 10;

  if (lastWordId) {
    const word = await prisma.word.findUnique({ where: { id: lastWordId } });
    if (word) {
      const mode = battleSession.mode as BattleMode;
      const timeLimits = [15, 12, 10];
      timeLimit = timeLimits[word.difficulty - 1] || 12;

      // Build question manually for the last word
      if (mode === "CN_TO_EN") {
        // Fetch distractor English words
        const distractors = await prisma.word.findMany({
          where: {
            examType: battleSession.examType,
            id: { not: lastWordId },
          },
          take: 4,
          select: { word: true },
        });
        const distractorWords = distractors.map((d) => d.word);
        const englishOptions = [word.word];
        for (const dw of distractorWords) {
          if (englishOptions.length >= 4) break;
          if (!englishOptions.includes(dw)) englishOptions.push(dw);
        }
        while (englishOptions.length < 4) englishOptions.push(`word_${englishOptions.length}`);
        // Shuffle
        for (let i = englishOptions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [englishOptions[i], englishOptions[j]] = [englishOptions[j], englishOptions[i]];
        }
        question = {
          wordId: word.id,
          word: word.word,
          phonetic: word.phonetic || undefined,
          prompt: word.meaning,
          options: englishOptions,
          correctIndex: englishOptions.indexOf(word.word),
          difficulty: word.difficulty,
          mode,
        };
      } else {
        // EN_TO_CN or LISTENING
        let distractorMeanings: string[] = [];
        if (word.distractors) {
          try { distractorMeanings = JSON.parse(word.distractors); } catch {}
        }

        // Fill remaining slots from other words' meanings (realistic distractors)
        const otherMeanings = await prisma.word.findMany({
          where: {
            examType: battleSession.examType,
            id: { not: lastWordId },
            meaning: { not: word.meaning },
          },
          take: 10,
          select: { meaning: true },
        });
        const pool = otherMeanings
          .map((w) => w.meaning)
          .filter((m) => !distractorMeanings.includes(m));
        // Shuffle pool
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        for (const m of pool) {
          if (distractorMeanings.length >= 3) break;
          distractorMeanings.push(m);
        }

        while (distractorMeanings.length < 3) {
          distractorMeanings.push(`其他释义 ${distractorMeanings.length + 1}`);
        }
        const options = [...distractorMeanings.slice(0, 3), word.meaning];
        for (let i = options.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [options[i], options[j]] = [options[j], options[i]];
        }
        question = {
          wordId: word.id,
          word: word.word,
          phonetic: word.phonetic || undefined,
          prompt: word.word,
          options,
          correctIndex: options.indexOf(word.meaning),
          difficulty: word.difficulty,
          mode,
        };
      }
    }
  }

  return NextResponse.json({
    sessionId: battleSession.id,
    status: battleSession.status,
    playerHp: battleSession.playerHp,
    maxHp: 5,
    combo: battleSession.combo,
    maxCombo: battleSession.maxCombo,
    enemiesDefeated: battleSession.enemiesDefeated,
    totalXp: battleSession.totalXp,
    currentQuestion: question,
    timeLimit,
  });
}
