import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { generateReadingPassage } from "@/lib/ai/claude";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const examTypeRaw = searchParams.get("examType") || "KAOYAN";
  const difficulty = parseInt(searchParams.get("difficulty") || "1");
  const year = searchParams.get("year") ? parseInt(searchParams.get("year")!) : undefined;

  // Validate examType against allowed values
  if (examTypeRaw !== "KAOYAN" && examTypeRaw !== "IELTS") {
    return NextResponse.json({ error: "无效的考试类型" }, { status: 400 });
  }
  const examType = examTypeRaw as "KAOYAN" | "IELTS";

  let existing: any;
  if (year) {
    existing = await prisma.readingPassage.findFirst({
      where: { examType, difficulty, year },
      orderBy: { createdAt: "desc" },
    });
  } else {
    existing = await prisma.readingPassage.findFirst({
      where: { examType, difficulty },
      orderBy: { createdAt: "desc" },
    });
  }

  if (existing) {
    return NextResponse.json({
      id: existing.id,
      title: existing.title,
      content: existing.content,
      year: existing.year,
      questions: JSON.parse(existing.questions),
    });
  }

  // Try AI generation
  const generated = await generateReadingPassage(examType, difficulty);

  if (generated) {
    const passage = await prisma.readingPassage.create({
      data: {
        examType,
        year: year || new Date().getFullYear(),
        difficulty,
        title: generated.title,
        content: generated.content,
        questions: JSON.stringify(generated.questions),
      },
    });

    return NextResponse.json({
      id: passage.id,
      title: passage.title,
      content: passage.content,
      year: passage.year,
      questions: generated.questions,
    });
  }

  // Fallback
  return NextResponse.json({
    id: "fallback",
    title: "Sample Reading",
    year: year || new Date().getFullYear(),
    content:
      "Technology has transformed education in the 21st century. Students now have access to vast resources through the internet, and online learning platforms have made education more accessible than ever before. However, some argue that traditional classroom learning still has irreplaceable value.",
    questions: [
      {
        question: "What is the main topic of the passage?",
        options: [
          "The impact of technology on education",
          "The history of the internet",
          "Traditional classroom learning",
          "Online learning platforms",
        ],
        correctIndex: 0,
      },
    ],
  });
}
