import { NextRequest, NextResponse } from "next/server";
import { generateCode } from "@/lib/auth/sms";

export async function POST(req: NextRequest) {
  const { phone } = await req.json();
  if (!phone || !/^1\d{10}$/.test(phone)) {
    return NextResponse.json({ error: "请输入正确的手机号" }, { status: 400 });
  }

  const { code, expiresIn } = await generateCode(phone);

  // Dev mode: return code directly
  const isDev = !process.env.TENCENT_SECRET_ID;
  return NextResponse.json({
    success: true,
    expiresIn,
    ...(isDev ? { devCode: code } : {}),
  });
}
