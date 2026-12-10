import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { createSession, verifyPassword, validEmail } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!validEmail(email) || !password || password.length > 200) {
      return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`SELECT id, name, email, password_hash FROM users WHERE email = ${email} LIMIT 1`;
    const user = rows[0] as { id: string; name: string; email: string; password_hash: string | null } | undefined;
    if (!user?.password_hash || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch {
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
