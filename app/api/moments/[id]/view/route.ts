import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view moments." }, { status: 401 });
    const { id } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`SELECT id, author_id FROM moments WHERE id=${id}::uuid AND expires_at > now() LIMIT 1`;
    if (!rows[0]) return NextResponse.json({ error: "This moment has expired." }, { status: 404 });
    if (rows[0].author_id === user.id) return NextResponse.json({ viewed: true, ownMoment: true });
    if (rows[0].author_id !== user.id) {
      const allowed = await sql`SELECT 1 FROM follows WHERE follower_id=${user.id} AND following_id=${rows[0].author_id} LIMIT 1`;
      if (!allowed.length) return NextResponse.json({ error: "Follow this member to view their moments." }, { status: 403 });
    }
    await sql`INSERT INTO moment_views (moment_id, viewer_id) VALUES (${id}::uuid, ${user.id}) ON CONFLICT (moment_id, viewer_id) DO NOTHING`;
    return NextResponse.json({ viewed: true });
  } catch { return NextResponse.json({ error: "Unable to record this view." }, { status: 400 }); }
}
