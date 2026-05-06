import crypto from "crypto";

const KEY_LEN = 64;
const SALT_LEN = 32;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(32).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const buf = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (buf.length !== expected.length) return false;
  return crypto.timingSafeEqual(buf, expected);
}
