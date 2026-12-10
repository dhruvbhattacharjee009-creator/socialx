import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { createSession, hashPassword, validEmail } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (name.length < 2 || name.length > 80 || !validEmail(email) || password.length < 10 || password.length > 200) {
      return NextResponse.json({ error: "Enter a valid name and email. Password must be 10–200 characters." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL!);
    const id = randomUUID();
    const passwordHash = hashPassword(password);
    const rows = await sql`INSERT INTO users (id, name, email, password_hash) VALUES (${id}, ${name}, ${email}, ${passwordHash}) ON CONFLICT (email) DO NOTHING RETURNING id, name, email`;
    if (!rows.length) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    await createSession(id);
    return NextResponse.json({ user: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 500 });
  }
}
