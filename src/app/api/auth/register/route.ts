import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const { phone, password } = await req.json();

    if (!phone || !/^1\d{10}$/.test(phone)) {
      return NextResponse.json({ error: "请输入正确的手机号" }, { status: 400 });
    }
    if (!password || password.length < 6) {
      return NextResponse.json({ error: "密码至少6位" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { phone } });

    // If already has password, it's a registered account
    if (existing?.passwordHash) {
      return NextResponse.json({ error: "该手机号已注册，请直接登录" }, { status: 409 });
    }

    // If exists via SMS but no password yet, set password and register
    const passwordHash = hashPassword(password);

    const user = existing
      ? await prisma.user.update({ where: { id: existing.id }, data: { passwordHash } })
      : await prisma.user.create({ data: { phone, passwordHash } });

    // New registrations (or SMS-to-password upgrades) need approval
    if (!user.approved) {
      return NextResponse.json({
        success: true,
        pendingApproval: true,
        message: "注册成功，请等待管理员审批",
      });
    }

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
  } catch (err) {
    console.error("[register]", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `服务器错误: ${message}` }, { status: 500 });
  }
}
