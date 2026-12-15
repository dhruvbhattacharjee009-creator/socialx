import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { validEmail } from "@/lib/auth";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!validEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.SOCIALX_FROM_EMAIL;
    if (!apiKey || !from) return NextResponse.json({ error: "Password reset email is not configured yet." }, { status: 503 });
    const sql = neon(process.env.DATABASE_URL!);
    const users = await sql`SELECT id,email FROM users WHERE email=${email} LIMIT 1`;
    if (users.length) {
      const token = randomBytes(32).toString("base64url");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await sql`DELETE FROM password_reset_tokens WHERE user_id=${users[0].id} OR expires_at < now()`;
      await sql`INSERT INTO password_reset_tokens (user_id,token_hash,expires_at) VALUES (${users[0].id},${tokenHash},now()+interval '30 minutes')`;
      const base = (process.env.NEXT_PUBLIC_APP_URL || "https://socialx-architect-320f.vercel.app").replace(/\/$/, "");
      const resetUrl = base + "/reset-password?token=" + encodeURIComponent(token);
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [email], subject: "Reset your SOCIALX password", html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111"><h1>SOCIALX</h1><h2>Reset your password</h2><p>We received a request to reset your SOCIALX password.</p><p><a href="${resetUrl}" style="display:inline-block;background:#111;color:#fff;padding:13px 20px;border-radius:8px;text-decoration:none">Choose a new password</a></p><p>This link expires in 30 minutes and can only be used once. If you didn't request it, you can ignore this email.</p></div>` })
      });
      if (!response.ok) return NextResponse.json({ error: "Unable to send the reset email right now." }, { status: 502 });
    }
    return NextResponse.json({ success: true, message: "If an account exists for this email, a reset link has been sent." });
  } catch {
    return NextResponse.json({ error: "Unable to process the password reset request." }, { status: 500 });
  }
}