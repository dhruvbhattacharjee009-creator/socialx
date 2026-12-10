import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view blocked members." }, { status: 401 });
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`SELECT b.blocked_id AS id,u.name,COALESCE(p.username,split_part(u.email,'@',1)) AS username,b.created_at FROM user_blocks b JOIN users u ON u.id=b.blocked_id LEFT JOIN profiles p ON p.user_id=u.id WHERE b.blocker_id=${user.id} ORDER BY b.created_at DESC`;
    return NextResponse.json({ blocks: rows });
  } catch { return NextResponse.json({ error: "Unable to load blocked members." }, { status: 500 }); }
}
export async function DELETE(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to manage blocked members." }, { status: 401 });
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "Choose a member to unblock." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    await sql`DELETE FROM user_blocks WHERE blocker_id=${user.id} AND blocked_id=${id}`;
    return NextResponse.json({ unblocked: true });
  } catch { return NextResponse.json({ error: "Unable to unblock member." }, { status: 500 }); }
}