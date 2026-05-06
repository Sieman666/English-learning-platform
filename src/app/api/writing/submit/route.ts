import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { reviewWriting } from "@/lib/ai/claude";
import type { ExamType } from "@/types/index";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { examType, prompt, essay } = (await req.json()) as {
    examType: string;
    prompt: string;
    essay: string;
  };

  if (!essay || !prompt || !examType) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  // Try AI review
  const et = examType as ExamType;
  const review = await reviewWriting(prompt, essay, et);

  const submission = await prisma.writingSubmission.create({
    data: {
      userId: session.userId,
      examType,
      prompt,
      essay,
      aiScore: review?.score ?? null,
      aiFeedback: review?.feedback ?? null,
      aiComment: review?.comment ?? null,
      aiGoodPoints: review?.goodPoints ?? null,
      aiWordErrors: review?.wordErrors ?? null,
    },
  });

  return NextResponse.json({
    id: submission.id,
    aiScore: submission.aiScore,
    aiFeedback: submission.aiFeedback,
    aiComment: submission.aiComment,
    aiGoodPoints: submission.aiGoodPoints,
    aiWordErrors: submission.aiWordErrors,
  });
}
