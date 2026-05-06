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

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) {
    return NextResponse.json({ error: "用户不存在，请重新登录" }, { status: 401 });
  }

  const existing = await prisma.wordMastery.findUnique({
    where: { userId_wordId: { userId: session.userId, wordId } },
  });

  if (!existing) {
    return NextResponse.json({ error: "未找到该单词的学习记录" }, { status: 404 });
  }

  // Reset mastery to low level — moves back to 待复习
  const newMastery = 0.3;
  await prisma.wordMastery.update({
    where: { id: existing.id },
    data: {
      masteryLevel: newMastery,
      nextReviewAt: new Date(), // due immediately
    },
  });

  // Sync wordsMastered count
  const word = await prisma.word.findUnique({ where: { id: wordId } });
  if (word) {
    const count = await prisma.wordMastery.count({
      where: { userId: session.userId, masteryLevel: { gte: 0.85 }, word: { examType: word.examType } },
    });
    await prisma.userProgress.updateMany({
      where: { userId: session.userId, examType: word.examType as any },
      data: { wordsMastered: count },
    });
  }

  return NextResponse.json({ masteryLevel: newMastery });
}
