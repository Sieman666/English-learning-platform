// Seed the default admin account. Run once: npx tsx prisma/seed-admin.ts

import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import crypto from "crypto";

const dbPath = (process.env.DATABASE_URL || "file:./dev.db").replace("file:", "");
const adapter = new PrismaBetterSqlite3({ url: dbPath });
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminPhone = process.env.ADMIN_PHONE || "13800000000";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123456";

  const salt = crypto.randomBytes(32).toString("hex");
  const hash = crypto.scryptSync(adminPassword, salt, 64).toString("hex");
  const passwordHash = `${salt}:${hash}`;

  const existing = await prisma.user.findUnique({ where: { phone: adminPhone } });
  if (existing) {
    await prisma.user.update({
      where: { phone: adminPhone },
      data: { role: "ADMIN", approved: true, passwordHash },
    });
    console.log(`Admin user updated: ${adminPhone}`);
  } else {
    await prisma.user.create({
      data: { phone: adminPhone, role: "ADMIN", approved: true, passwordHash },
    });
    console.log(`Admin user created: ${adminPhone}`);
  }

  // Also approve all existing users (they pre-date the approval system)
  const result = await prisma.user.updateMany({
    where: { role: "USER", approved: false },
    data: { approved: true },
  });
  console.log(`Approved ${result.count} existing users`);

  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
