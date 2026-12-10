import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { neon } from "@neondatabase/serverless";

const COOKIE_NAME = "socialx_session";
const SESSION_DAYS = 14;

export type SessionUser = { id: string; name: string; email: string };

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, expected] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  const sql = neon(process.env.DATABASE_URL!);
  await sql`INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (${randomBytes(16).toString("hex")}, ${userId}, ${tokenHash}, ${expiresAt.toISOString()})`;
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", expires: expiresAt,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token || !process.env.DATABASE_URL) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`SELECT u.id, u.name, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ${tokenHash} AND s.expires_at > now() LIMIT 1`;
  return (rows[0] as SessionUser | undefined) ?? null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token && process.env.DATABASE_URL) {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const sql = neon(process.env.DATABASE_URL);
    await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`;
  }
  jar.delete(COOKIE_NAME);
}

export function validEmail(value: string) {
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value);
}
