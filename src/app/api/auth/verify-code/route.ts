import { NextRequest, NextResponse } from "next/server";
import { verifyCode } from "@/lib/auth/sms";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { phone, code } = await req.json();
  if (!phone || !code) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  const valid = await verifyCode(phone, code);
  if (!valid) {
    return NextResponse.json({ error: "验证码错误或已过期" }, { status: 401 });
  }

  // Upsert user
  let user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    return NextResponse.json({ error: "请先注册账号" }, { status: 403 });
  }

  if (!user.approved) {
    return NextResponse.json({ error: "账号待审批，请等待管理员批准" }, { status: 403 });
  }

  // Check if user has onboarded
  const progressCount = await prisma.userProgress.count({
    where: { userId: user.id },
  });

  await createSession(user.id, user.phone, user.role);

  return NextResponse.json({
    success: true,
    user: {
      id: user.id,
      phone: user.phone,
      hasOnboarded: progressCount > 0,
      role: user.role,
    },
  });
}
