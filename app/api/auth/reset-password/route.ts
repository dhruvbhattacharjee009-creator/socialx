import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (token.length < 30 || password.length < 10 || password.length > 200)
      return NextResponse.json({ error: "Use a valid reset link and a password of at least 10 characters." }, { status: 400 });
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`SELECT user_id FROM password_reset_tokens WHERE token_hash=${tokenHash} AND expires_at>now() LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "This reset link is invalid or has expired. Request another one." }, { status: 400 });
    await sql`UPDATE users SET password_hash=${hashPassword(password)} WHERE id=${rows[0].user_id}`;
    await sql`DELETE FROM password_reset_tokens WHERE user_id=${rows[0].user_id}`;
    await sql`DELETE FROM sessions WHERE user_id=${rows[0].user_id}`;
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to reset the password right now." }, { status: 500 });
  }
}