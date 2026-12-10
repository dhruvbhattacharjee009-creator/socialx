import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Context) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to follow members." }, { status: 401 });
    const { id } = await params;
    if (id === user.id) return NextResponse.json({ error: "You cannot follow yourself." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    const target = await sql`SELECT id FROM users WHERE id = ${id} LIMIT 1`;
    if (!target.length) return NextResponse.json({ error: "Member not found." }, { status: 404 });
    const existing = await sql`SELECT 1 FROM follows WHERE follower_id = ${user.id} AND following_id = ${id} LIMIT 1`;
    if (existing.length) {
      await sql`DELETE FROM follows WHERE follower_id = ${user.id} AND following_id = ${id}`;
      return NextResponse.json({ following: false });
    }
    await sql`INSERT INTO follows (follower_id, following_id) VALUES (${user.id}, ${id}) ON CONFLICT DO NOTHING`;
    await sql`INSERT INTO notifications (recipient_id, actor_id, type) VALUES (${id}, ${user.id}, 'follow')`;
    return NextResponse.json({ following: true });
  } catch {
    return NextResponse.json({ error: "Unable to update follow." }, { status: 500 });
  }
}
