import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { pickNextQuestion } from "@/lib/battle/matchmaking";
import { calculateXp } from "@/lib/battle/scoring";
import { updateMastery, countMasteredWords, updateDailyStreak } from "@/lib/knowledge/tracker";
import { getLevelInfo } from "@/lib/level";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { sessionId } = await params;
  const { wordId, answer, answerIndex, correctIndex, timeSpentMs } = (await req.json()) as {
    wordId: string;
    answer: string;
    answerIndex: number;
    correctIndex: number;
    timeSpentMs: number;
  };

  const battleSession = await prisma.battleSession.findUnique({
    where: { id: sessionId },
  });

  if (!battleSession || battleSession.userId !== session.userId) {
    return NextResponse.json({ error: "会话不存在" }, { status: 404 });
  }

  if (battleSession.status !== "IN_PROGRESS") {
    return NextResponse.json({ error: "对战已结束" }, { status: 400 });
  }

  // Get the word
  const word = await prisma.word.findUnique({ where: { id: wordId } });
  if (!word) {
    return NextResponse.json({ error: "题目不存在" }, { status: 404 });
  }

  // Determine correctness by comparing selected index to correct index
  const usedIds: string[] = JSON.parse(battleSession.usedWordIds);
  const correct = answerIndex >= 0 && answerIndex === correctIndex;

  // Update mastery
  const newMastery = await updateMastery(session.userId, wordId, correct);

  // Get current mastery for XP calculation
  let currentMastery = 0;
  const masteryRecord = await prisma.wordMastery.findUnique({
    where: { userId_wordId: { userId: session.userId, wordId } },
  });
  currentMastery = masteryRecord?.masteryLevel ?? 0;

  const timeLimits = [15, 12, 10];
  const timeLimit = timeLimits[word.difficulty - 1] || 12;
  const timeLimitMs = timeLimit * 1000;

  // Calculate XP
  const xpEarned = correct
    ? calculateXp({
        difficulty: word.difficulty,
        combo: battleSession.combo,
        timeSpentMs,
        timeLimitMs,
        masteryLevel: currentMastery,
      })
    : 0;

  // Update combo and HP
  const newCombo = correct ? battleSession.combo + 1 : 0;
  const newHp = correct ? battleSession.playerHp : battleSession.playerHp - 1;

  // Save submission
  await prisma.submission.create({
    data: {
      sessionId,
      wordId,
      correct,
      userAnswer: answer,
      timeSpentMs,
      xpEarned,
    },
  });

  // Check session end conditions
  let sessionEnded = false;
  let sessionStatus = battleSession.status;

  if (newHp <= 0) {
    sessionEnded = true;
    sessionStatus = "LOST";
  } else {
    // Check if there are more words available
    const remaining = await prisma.word.count({
      where: {
        examType: battleSession.examType,
        id: { notIn: usedIds },
      },
    });
    if (remaining === 0 && !correct) {
      // No more words and just answered wrong - might still have HP
      // Continue if HP > 0
    } else if (remaining === 0) {
      sessionEnded = true;
      sessionStatus = "WON";
    }
  }

  // Get next question if session continues
  let nextQuestion = null;
  if (!sessionEnded && correct) {
    const newUsedIds = [...usedIds];
    nextQuestion = await pickNextQuestion(
      battleSession.examType as "KAOYAN" | "IELTS",
      session.userId,
      newUsedIds,
      newCombo,
      battleSession.mode as "EN_TO_CN" | "CN_TO_EN" | "LISTENING"
    );
    if (!nextQuestion) {
      sessionEnded = true;
      sessionStatus = "WON";
    }
  } else if (!sessionEnded && !correct) {
    // Wrong answer: get same difficulty or easier question
    nextQuestion = await pickNextQuestion(
      battleSession.examType as "KAOYAN" | "IELTS",
      session.userId,
      usedIds,
      Math.max(0, newCombo),
      battleSession.mode as "EN_TO_CN" | "CN_TO_EN" | "LISTENING"
    );
    if (!nextQuestion) {
      sessionEnded = true;
      sessionStatus = newHp > 0 ? "WON" : "LOST";
    }
  }

  // Update battle session
  const updateData: Record<string, unknown> = {
    combo: newCombo,
    maxCombo: Math.max(battleSession.maxCombo, newCombo),
    playerHp: newHp,
    totalXp: battleSession.totalXp + xpEarned,
  };

  if (correct) {
    updateData.enemiesDefeated = battleSession.enemiesDefeated + 1;
  }

  if (nextQuestion) {
    updateData.usedWordIds = JSON.stringify([...usedIds, nextQuestion.wordId]);
  }

  if (sessionEnded) {
    updateData.status = sessionStatus;
    updateData.endedAt = new Date();
  }

  await prisma.battleSession.update({
    where: { id: sessionId },
    data: updateData as any,
  });

  // If session ended, update user progress
  if (sessionEnded) {
    const progress = await prisma.userProgress.findUnique({
      where: {
        userId_examType: {
          userId: session.userId,
          examType: battleSession.examType,
        },
      },
    });

    if (progress) {
      // Accumulate ALL XP from this session, not just the last answer
      const sessionTotalXp = battleSession.totalXp + xpEarned;

      // Track daily streak
      const { streakBonus } = await updateDailyStreak(session.userId, battleSession.examType);

      const newXp = progress.xp + sessionTotalXp + streakBonus;
      const newTotalBattles = progress.totalBattles + 1;
      const newTotalWins = sessionStatus === "WON" ? progress.totalWins + 1 : progress.totalWins;
      const newBestCombo = Math.max(progress.bestCombo, Math.max(battleSession.maxCombo, newCombo));

      // Recalculate level
      const wordsMastered = await countMasteredWords(session.userId, battleSession.examType as "KAOYAN" | "IELTS");
      const levelInfo = getLevelInfo(wordsMastered, progress.bossCleared, newXp);

      await prisma.userProgress.update({
        where: { id: progress.id },
        data: {
          totalBattles: newTotalBattles,
          totalWins: newTotalWins,
          bestCombo: newBestCombo,
          xp: newXp,
          level: levelInfo.level,
          wordsMastered,
        },
      });
    }
  }

  return NextResponse.json({
    correct,
    xpEarned,
    playerHp: newHp,
    combo: newCombo,
    masteryLevel: newMastery,
    correctAnswer: correct ? undefined : (battleSession.mode === "CN_TO_EN" ? word.word : word.meaning),
    newEnemy: nextQuestion
      ? {
          ...nextQuestion,
          timeLimit: timeLimits[(nextQuestion.difficulty as number) - 1] || 12,
        }
      : null,
    sessionEnded,
    sessionStatus: sessionEnded ? sessionStatus : undefined,
  });
}
