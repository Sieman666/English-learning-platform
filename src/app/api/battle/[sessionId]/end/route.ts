import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function POST(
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

  // Only award XP for sessions that haven't already ended (prevents double-counting
  // when a session already ended naturally via the submit route)
  if (battleSession.status === "IN_PROGRESS") {
    const progress = await prisma.userProgress.findUnique({
      where: {
        userId_examType: {
          userId: session.userId,
          examType: battleSession.examType,
        },
      },
    });

    if (progress) {
      const { streakBonus } = await (await import("@/lib/knowledge/tracker")).updateDailyStreak(session.userId, battleSession.examType);
      const newXp = progress.xp + battleSession.totalXp + streakBonus;
      const wordsMastered = await (await import("@/lib/knowledge/tracker")).countMasteredWords(session.userId, battleSession.examType as "KAOYAN" | "IELTS");
      const levelInfo = (await import("@/lib/level")).getLevelInfo(wordsMastered, progress.bossCleared, newXp);

      await prisma.userProgress.update({
        where: { id: progress.id },
        data: {
          xp: newXp,
          totalBattles: progress.totalBattles + 1,
          totalWins: progress.totalWins, // didn't win, just ended
          bestCombo: Math.max(progress.bestCombo, battleSession.maxCombo),
          level: levelInfo.level,
          wordsMastered,
        },
      });
    }

    await prisma.battleSession.update({
      where: { id: sessionId },
      data: { status: "LOST", endedAt: new Date() },
    });
  }

  return NextResponse.json({
    success: true,
    summary: {
      enemiesDefeated: battleSession.enemiesDefeated,
      maxCombo: battleSession.maxCombo,
      totalXp: battleSession.totalXp,
    },
  });
}
