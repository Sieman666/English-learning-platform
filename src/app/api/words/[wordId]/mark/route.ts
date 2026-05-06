import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ wordId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { wordId } = await params;
  const { correct } = (await req.json()) as { correct: boolean };

  // Verify user still exists (seed may have wiped users)
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) {
    return NextResponse.json({ error: "用户不存在，请重新登录" }, { status: 401 });
  }

  const existing = await prisma.wordMastery.findUnique({
    where: { userId_wordId: { userId: session.userId, wordId } },
  });

  const currentMastery = existing?.masteryLevel ?? 0;

  // Get the word to find its examType
  const word = await prisma.word.findUnique({ where: { id: wordId } });
  const examType = word?.examType;

  if (correct) {
    // "掌握" — boost mastery to at least 0.9 so it disappears from review
    const newMastery = Math.min(1, Math.max(0.9, currentMastery + 0.3));
    await prisma.wordMastery.upsert({
      where: { userId_wordId: { userId: session.userId, wordId } },
      create: {
        userId: session.userId,
        wordId,
        masteryLevel: newMastery,
        timesCorrect: 1,
        timesWrong: 0,
        lastSeenAt: new Date(),
        nextReviewAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
      update: {
        masteryLevel: newMastery,
        timesCorrect: (existing?.timesCorrect ?? 0) + 1,
        lastSeenAt: new Date(),
        nextReviewAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    });

    // Sync wordsMastered to UserProgress
    if (examType) {
      const count = await prisma.wordMastery.count({
        where: { userId: session.userId, masteryLevel: { gte: 0.85 }, word: { examType } },
      });
      await prisma.userProgress.updateMany({
        where: { userId: session.userId, examType: examType as any },
        data: { wordsMastered: count },
      });
    }

    return NextResponse.json({ masteryLevel: newMastery });
  } else {
    // "不熟" — drop mastery and set review to NOW
    const newMastery = Math.max(0, currentMastery - 0.15);
    await prisma.wordMastery.upsert({
      where: { userId_wordId: { userId: session.userId, wordId } },
      create: {
        userId: session.userId,
        wordId,
        masteryLevel: newMastery,
        timesCorrect: 0,
        timesWrong: 1,
        lastSeenAt: new Date(),
        nextReviewAt: new Date(), // NOW — show in review immediately
      },
      update: {
        masteryLevel: newMastery,
        timesWrong: (existing?.timesWrong ?? 0) + 1,
        lastSeenAt: new Date(),
        nextReviewAt: new Date(), // NOW
      },
    });
    return NextResponse.json({ masteryLevel: newMastery });
  }
}
