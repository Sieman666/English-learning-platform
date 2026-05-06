import { prisma } from "@/lib/prisma";

export async function updateMastery(
  userId: string,
  wordId: string,
  correct: boolean
): Promise<number> {
  const existing = await prisma.wordMastery.findUnique({
    where: { userId_wordId: { userId, wordId } },
  });

  const currentMastery = existing?.masteryLevel ?? 0.0;
  let newMastery: number;

  if (correct) {
    const gap = 1.0 - currentMastery;
    newMastery = currentMastery + gap * 0.15;
  } else {
    newMastery = Math.max(0, currentMastery - 0.1);
  }

  // Calculate next review time. Wrong answers go to immediate review.
  const nextReviewAt = getNextReviewTime(newMastery, !correct);

  await prisma.wordMastery.upsert({
    where: { userId_wordId: { userId, wordId } },
    create: {
      userId,
      wordId,
      masteryLevel: newMastery,
      timesCorrect: correct ? 1 : 0,
      timesWrong: correct ? 0 : 1,
      lastSeenAt: new Date(),
      nextReviewAt,
    },
    update: {
      masteryLevel: newMastery,
      timesCorrect: correct ? (existing?.timesCorrect ?? 0) + 1 : (existing?.timesCorrect ?? 0),
      timesWrong: correct ? (existing?.timesWrong ?? 0) : (existing?.timesWrong ?? 0) + 1,
      lastSeenAt: new Date(),
      nextReviewAt,
    },
  });

  return newMastery;
}

function getNextReviewTime(mastery: number, forceImmediate = false): Date {
  if (forceImmediate) return new Date();
  let hours: number;
  if (mastery < 0.3) hours = 6;
  else if (mastery < 0.6) hours = 24;
  else if (mastery < 0.8) hours = 72; // 3 days
  else if (mastery < 0.9) hours = 168; // 7 days
  else hours = 336; // 14 days
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export async function countMasteredWords(userId: string, examType: string): Promise<number> {
  const count = await prisma.wordMastery.count({
    where: {
      userId,
      masteryLevel: { gte: 0.85 },
      word: { examType },
    },
  });
  return count;
}

export async function getReviewDueCount(userId: string, examType: string): Promise<number> {
  const count = await prisma.wordMastery.count({
    where: {
      userId,
      nextReviewAt: { lte: new Date() },
      word: { examType },
    },
  });
  return count;
}

export async function updateDailyStreak(
  userId: string,
  examType: string
): Promise<{ currentStreak: number; longestStreak: number; streakBonus: number }> {
  const progress = await prisma.userProgress.findUnique({
    where: { userId_examType: { userId, examType } },
  });
  if (!progress) return { currentStreak: 0, longestStreak: 0, streakBonus: 0 };

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  let newStreak = 1;
  if (progress.lastActiveDate === yesterday) {
    newStreak = progress.currentStreak + 1;
  } else if (progress.lastActiveDate === today) {
    newStreak = progress.currentStreak; // already active today
  }

  const newLongest = Math.max(progress.longestStreak, newStreak);
  const streakBonus = newStreak >= 7 ? Math.floor(newStreak / 7) * 25 : 0;

  await prisma.userProgress.update({
    where: { id: progress.id },
    data: {
      currentStreak: newStreak,
      longestStreak: newLongest,
      lastActiveDate: today,
    },
  });

  return { currentStreak: newStreak, longestStreak: newLongest, streakBonus };
}
