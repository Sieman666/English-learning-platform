import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { ExamType } from "@/types/index";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { examType } = (await req.json()) as { examType: ExamType };
  if (!examType || !["KAOYAN", "IELTS"].includes(examType)) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  // Create progress for the selected exam type if not exists
  await prisma.userProgress.upsert({
    where: { userId_examType: { userId: session.userId, examType } },
    create: { userId: session.userId, examType },
    update: {},
  });

  return NextResponse.json({ success: true });
}
