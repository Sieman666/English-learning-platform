import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const { phone, password } = await req.json();

    if (!phone || !password) {
      return NextResponse.json({ error: "请输入手机号和密码" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "账号未注册，请先注册" }, { status: 401 });
    }

    if (!user.approved) {
      return NextResponse.json({ error: "账号待审批，请等待管理员批准" }, { status: 403 });
    }

    const valid = verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "密码错误" }, { status: 401 });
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
    console.error("[login]", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `服务器错误: ${message}` }, { status: 500 });
  }
}
