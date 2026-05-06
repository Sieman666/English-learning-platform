import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const examType = searchParams.get("examType") || "KAOYAN";
  const page = parseInt(searchParams.get("page") || "0");
  const pageSize = Math.min(parseInt(searchParams.get("pageSize") || "20"), 100);

  const where = {
    userId: session.userId,
    masteryLevel: { lt: 0.85 },
    nextReviewAt: { lte: new Date() },
    word: { examType },
  };

  const [dueReviews, total] = await Promise.all([
    prisma.wordMastery.findMany({
      where,
      include: { word: true },
      orderBy: { nextReviewAt: "asc" },
      skip: page * pageSize,
      take: pageSize,
    }),
    prisma.wordMastery.count({ where }),
  ]);

  const words = dueReviews.map((m) => ({
    id: m.word.id,
    word: m.word.word,
    phonetic: m.word.phonetic,
    meaning: m.word.meaning,
    example: m.word.example,
    difficulty: m.word.difficulty,
    topic: m.word.topic,
    mastery: {
      masteryLevel: m.masteryLevel,
      timesCorrect: m.timesCorrect,
      timesWrong: m.timesWrong,
    },
  }));

  return NextResponse.json({ words, total, page, pageSize });
}
