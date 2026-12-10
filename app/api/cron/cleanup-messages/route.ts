import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const sql = neon(process.env.DATABASE_URL!);
    const result = await sql`DELETE FROM messages WHERE expires_at <= now() RETURNING id`;
    const expiredMoments = await sql`DELETE FROM moments WHERE expires_at <= now() RETURNING id`;
    return NextResponse.json({ deletedMessages: result.length, deletedMoments: expiredMoments.length });
  } catch { return NextResponse.json({ error: "Cleanup failed." }, { status: 500 }); }
}