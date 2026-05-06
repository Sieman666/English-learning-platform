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
  const pageSize = Math.min(parseInt(searchParams.get("pageSize") || "50"), 100);

  // 全部词库: only show words the user has never interacted with
  const interactedWordIds = (
    await prisma.wordMastery.findMany({
      where: { userId: session.userId },
      select: { wordId: true },
    })
  ).map((m) => m.wordId);

  const where = {
    examType,
    id: { notIn: interactedWordIds },
  };

  const [words, total, masteryRecords] = await Promise.all([
    prisma.word.findMany({
      where,
      orderBy: { difficulty: "asc" },
      skip: page * pageSize,
      take: pageSize,
      select: {
        id: true,
        word: true,
        phonetic: true,
        meaning: true,
        example: true,
        difficulty: true,
        topic: true,
      },
    }),
    prisma.word.count({ where }),
    prisma.wordMastery.findMany({
      where: { userId: session.userId },
      select: { wordId: true, masteryLevel: true, timesCorrect: true, timesWrong: true },
    }),
  ]);

  const masteryMap = new Map(
    masteryRecords.map((m) => [m.wordId, m])
  );

  const wordsWithMastery = words.map((w) => {
    const m = masteryMap.get(w.id);
    return {
      ...w,
      mastery: m ? {
        masteryLevel: m.masteryLevel,
        timesCorrect: m.timesCorrect,
        timesWrong: m.timesWrong,
      } : undefined,
    };
  });

  return NextResponse.json({ words: wordsWithMastery, total, page, pageSize });
}
