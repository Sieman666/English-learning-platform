import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getLevelInfo, LEVELS } from "@/lib/level";
import { countMasteredWords, getReviewDueCount } from "@/lib/knowledge/tracker";
import type { ExamType } from "@/types/index";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { progress: true },
  });

  if (!user) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  const examTypes: ExamType[] = ["KAOYAN", "IELTS"];
  const progressData = await Promise.all(
    examTypes.map(async (et) => {
      const p = user.progress.find((p) => p.examType === et);
      const wordsMastered = await countMasteredWords(session.userId, et);
      const reviewDue = await getReviewDueCount(session.userId, et);

      if (p) {
        const levelInfo = getLevelInfo(wordsMastered, p.bossCleared, p.xp);
        return {
          examType: et,
          level: levelInfo.level,
          levelTitle: levelInfo.title,
          xp: p.xp,
          wordsMastered,
          totalBattles: p.totalBattles,
          totalWins: p.totalWins,
          bestCombo: p.bestCombo,
          bossCleared: p.bossCleared,
          nextLevelXp: levelInfo.nextLevelXp,
          reviewDue,
          currentStreak: p.currentStreak,
          longestStreak: p.longestStreak,
          lastActiveDate: p.lastActiveDate,
        };
      }
      return {
        examType: et,
        level: 1,
        levelTitle: "英语小白",
        xp: 0,
        wordsMastered: 0,
        totalBattles: 0,
        totalWins: 0,
        bestCombo: 0,
        bossCleared: 0,
        nextLevelXp: LEVELS[1].xpRequired,
        reviewDue: 0,
        currentStreak: 0,
        longestStreak: 0,
        lastActiveDate: null,
      };
    })
  );

  return NextResponse.json({
    id: user.id,
    phone: user.phone,
    role: user.role,
    progress: progressData,
  });
}
