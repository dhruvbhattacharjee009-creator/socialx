import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Context) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to block a member." }, { status: 401 });
    const { id } = await params;
    if (!id || id === user.id) return NextResponse.json({ error: "You cannot block this member." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    const target = await sql`SELECT id FROM users WHERE id=${id} LIMIT 1`;
    if (!target.length) return NextResponse.json({ error: "Member not found." }, { status: 404 });
    await sql`INSERT INTO user_blocks (blocker_id,blocked_id) VALUES (${user.id},${id}) ON CONFLICT DO NOTHING`;
    await sql`DELETE FROM follows WHERE (follower_id=${user.id} AND following_id=${id}) OR (follower_id=${id} AND following_id=${user.id})`;
    return NextResponse.json({ blocked: true });
  } catch { return NextResponse.json({ error: "Unable to block this member." }, { status: 500 }); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to manage blocked members." }, { status: 401 });
    const { id } = await params;
    const sql = neon(process.env.DATABASE_URL!);
    await sql`DELETE FROM user_blocks WHERE blocker_id=${user.id} AND blocked_id=${id}`;
    return NextResponse.json({ blocked: false });
  } catch { return NextResponse.json({ error: "Unable to unblock this member." }, { status: 500 }); }
}
