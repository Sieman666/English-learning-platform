import { prisma } from "@/lib/prisma";

export async function generateCode(phone: string): Promise<{ code: string; expiresIn: number }> {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

  // Invalidate old codes for this phone
  await prisma.smsCode.updateMany({
    where: { phone, used: false },
    data: { used: true },
  });

  await prisma.smsCode.create({
    data: { phone, code, expiresAt },
  });

  return { code, expiresIn: 300 };
}

export async function verifyCode(phone: string, code: string): Promise<boolean> {
  const record = await prisma.smsCode.findFirst({
    where: {
      phone,
      code,
      used: false,
      expiresAt: { gt: new Date() },
    },
  });

  if (!record) return false;

  await prisma.smsCode.update({
    where: { id: record.id },
    data: { used: true },
  });

  return true;
}
