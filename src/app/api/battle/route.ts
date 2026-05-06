import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { pickNextQuestion } from "@/lib/battle/matchmaking";
import type { ExamType, BattleMode } from "@/types/index";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { examType, mode } = (await req.json()) as {
    examType: ExamType;
    mode: BattleMode;
  };

  if (!examType || !mode) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  // Ensure user has progress for this exam type
  await prisma.userProgress.upsert({
    where: { userId_examType: { userId: session.userId, examType } },
    create: { userId: session.userId, examType },
    update: {},
  });

  // Pick first question
  const question = await pickNextQuestion(examType, session.userId, [], 0, mode);
  if (!question) {
    return NextResponse.json({ error: "题库为空" }, { status: 500 });
  }

  // Create battle session
  const battleSession = await prisma.battleSession.create({
    data: {
      userId: session.userId,
      examType,
      mode,
      usedWordIds: JSON.stringify([question.wordId]),
    },
  });

  // Time limit based on difficulty: 15s, 12s, 10s
  const timeLimits = [15, 12, 10];
  const timeLimit = timeLimits[question.difficulty - 1] || 12;

  return NextResponse.json({
    sessionId: battleSession.id,
    question,
    timeLimit,
    playerHp: battleSession.playerHp,
    maxHp: 5,
  });
}
