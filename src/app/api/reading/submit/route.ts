import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getLevelInfo } from "@/lib/level";
import { countMasteredWords, updateDailyStreak } from "@/lib/knowledge/tracker";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { examType, correctCount, totalCount } = (await req.json()) as {
    examType: string;
    correctCount: number;
    totalCount: number;
  };

  const passed = correctCount >= totalCount / 2;

  if (!passed) {
    return NextResponse.json({ passed: false, bossClearedIncrement: 0 });
  }

  const progress = await prisma.userProgress.findUnique({
    where: {
      userId_examType: { userId: session.userId, examType },
    },
  });

  if (!progress) {
    return NextResponse.json({ error: "进度不存在" }, { status: 404 });
  }

  const newBossCleared = progress.bossCleared + 1;

  // Track daily streak
  const { streakBonus } = await updateDailyStreak(session.userId, examType);

  const wordsMastered = await countMasteredWords(session.userId, examType as "KAOYAN" | "IELTS");
  const levelInfo = getLevelInfo(wordsMastered, newBossCleared, progress.xp + streakBonus);

  await prisma.userProgress.update({
    where: { id: progress.id },
    data: {
      bossCleared: newBossCleared,
      level: levelInfo.level,
      xp: progress.xp + streakBonus,
    },
  });

  return NextResponse.json({
    passed: true,
    bossCleared: newBossCleared,
    newLevel: levelInfo.level !== progress.level ? levelInfo.level : undefined,
    newLevelTitle: levelInfo.level !== progress.level ? levelInfo.title : undefined,
  });
}
