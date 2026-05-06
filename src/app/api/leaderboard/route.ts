import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const examType = searchParams.get("examType") || "KAOYAN";

  const top = await prisma.userProgress.findMany({
    where: { examType },
    orderBy: { xp: "desc" },
    take: 50,
    include: { user: { select: { phone: true } } },
  });

  const entries = top.map((p, i) => ({
    rank: i + 1,
    phone: p.user.phone.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2"),
    xp: p.xp,
    level: p.level,
    wordsMastered: p.wordsMastered,
    totalBattles: p.totalBattles,
    bestCombo: p.bestCombo,
  }));

  return NextResponse.json({ entries });
}
