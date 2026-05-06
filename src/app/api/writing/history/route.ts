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

  const submissions = await prisma.writingSubmission.findMany({
    where: { userId: session.userId, examType },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ submissions });
}
