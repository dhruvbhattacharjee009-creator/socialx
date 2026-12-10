import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
const reasons = new Set(["spam","harassment","hate_or_abuse","impersonation","inappropriate_content","scam_or_fraud","other"]);
const targets = new Set(["user","post","moment","comment"]);
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to report content." }, { status: 401 });
    const body = await request.json();
    const targetType = typeof body.targetType === "string" ? body.targetType : "";
    const targetId = typeof body.targetId === "string" ? body.targetId.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason : "";
    const details = typeof body.details === "string" ? body.details.trim().slice(0,1000) : "";
    if (!targets.has(targetType) || !targetId || targetId.length > 100 || !reasons.has(reason))
      return NextResponse.json({ error: "Choose valid content and a report reason." }, { status: 400 });
    if (targetType === "user" && targetId === user.id)
      return NextResponse.json({ error: "You cannot report your own account." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    let found: unknown[] = [];
    if (targetType === "user") found = await sql`SELECT id FROM users WHERE id=${targetId} LIMIT 1`;
    if (targetType === "post") found = await sql`SELECT id FROM posts WHERE id=${targetId} LIMIT 1`;
    if (targetType === "moment") found = await sql`SELECT id FROM moments WHERE id=${targetId} AND expires_at > now() LIMIT 1`;
    if (targetType === "comment") found = await sql`SELECT id FROM comments WHERE id=${targetId} LIMIT 1`;
    if (!found.length) return NextResponse.json({ error: "The reported content could not be found." }, { status: 404 });
    const prior = await sql`SELECT id FROM content_reports WHERE reporter_id=${user.id} AND target_type=${targetType} AND target_id=${targetId} AND status IN ('open','reviewing') LIMIT 1`;
    if (prior.length) return NextResponse.json({ submitted: true, duplicate: true });
    await sql`INSERT INTO content_reports (reporter_id,target_type,target_id,reason,details) VALUES (${user.id},${targetType},${targetId},${reason},${details || null})`;
    return NextResponse.json({ submitted: true }, { status: 201 });
  } catch { return NextResponse.json({ error: "Unable to submit this report." }, { status: 500 }); }
}
